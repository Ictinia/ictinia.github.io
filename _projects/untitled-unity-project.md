---
title: Untitled Unity Project
engine: Unity
languages: [C#]
tools: [Unity Version Control]
order: 1
image: /images/uup/placeholder.jpg
gif: /images/uup/placeholder.jpg
---

Currently working on a platforming game in Unity using C# scripting.

## Contributions
### Dialogue
<div class="text-image" markdown="1">
![Dialogue](/images/uup/testdialogue.png)

Made a simple dialogue testing box, where you can type in a sentence you want to hear back from an NPC and you can slide around the parameters until you hear the voice you like.
</div>

### Speech Logic
```C#
using System.Collections;
using UnityEngine;

public class SpeechNPC : MonoBehaviour
{
    //headers are for unity to create parameters
    [Header("Sound")]
    public AudioClip syllableSound;
    public float baseVolume = 0.8f;
    public float pitchVariation = 0.06f;
    public float syllableSpacing = 0.9f;
    public float wordPause = 0.08f;
    public float punctuationPause = 0.3f;

    [Header("Voice Mods")]
    public VoiceMod pitch = new VoiceMod("Pitch", 0.5f, 2f, 1f);
    public VoiceMod size = new VoiceMod("Size", 0.3f, 3f, 1f);

    public VoiceMod[] Mods { get; private set; }

    Coroutine talking;
    SpeechOutput output;
    int sampleRate;
    float[] clipData;
    int clipRate;
    AudioClip loadedClip;

    //setup npc
    void Awake()
    {
        //need this for audio playback, bugs out if sample rate doesn't match computer 
        sampleRate = AudioSettings.outputSampleRate;

        Mods = new[] { pitch, size };
        foreach (var m in Mods)
            m.SaveDefault();

        LoadClip();
    }

    //input check function
    public void Say(string text)
    {
        if (string.IsNullOrWhiteSpace(text)) return;

        output = SpeechOutput.Get();
        if (output == null)
        {
            Debug.LogWarning("No listener")
            return;
        }

        if (syllableSound != loadedClip || clipData == null)
            LoadClip();

        if (clipData == null)
        {
            Debug.LogWarning("No syllable sound")
            return;
        }

        Stop();
        talking = StartCoroutine(Talk(text));
    }

    public void Stop()
    {
        if (talking != null) StopCoroutine(talking);
        talking = null;
    }

    //add other mods here later
    void ApplyMods(VoiceParams p)
    {
        p.pitch *= pitch.value;

        p.pitch /= Mathf.Pow(size.value, 0.8f);
        p.spacing *= Mathf.Lerp(1f, size.value, 0.3f);
        p.volume *= Mathf.Lerp(0.8f, 1.2f, size.Normalized);
    }

    //uses the params in the UI box
    VoiceParams BuildParams()
    {
        var p = new VoiceParams
        {
            pitch = 1f,
            volume = baseVolume,
            variation = pitchVariation,
            spacing = syllableSpacing
        };

        ApplyMods(p);
        return p;
    }

    //builds sentence and can pause function
    IEnumerator Talk(string text)
    {
        string word = "";

        foreach (char c in text + " ")
        {
            if (char.IsLetterOrDigit(c) || c == '\'')
            {
                word += c;
                continue;
            }

            if (word.Length > 0)
            {
                yield return SpeakWord(word);
                word = "";
            }

            if (".,!?;:".IndexOf(c) >= 0)
                yield return new WaitForSeconds(punctuationPause);
            else if (char.IsWhiteSpace(c))
                yield return new WaitForSeconds(wordPause);
        }

        talking = null;
    }

    //plays sound x times, based on how many syllables are in word
    IEnumerator SpeakWord(string word)
    {
        int syllables = CountSyllables(word);

        for (int i = 0; i < syllables; i++)
        {
            VoiceParams p = BuildParams();
            float[] samples = BuildSyllable(p);
            output.Play(samples, Mathf.Clamp01(p.volume));

            yield return new WaitForSeconds(samples.Length / (float)sampleRate * p.spacing);
        }
    }

    //included y here, but can remove if too many sounds is annoying
    int CountSyllables(string word)
    {
        string w = word.ToLowerInvariant();
        int count = 0;
        bool lastWasVowel = false;

        foreach (char c in w)
        {
            bool vowel = "aeiouy".IndexOf(c) >= 0;
            if (vowel && !lastWasVowel) count++;
            lastWasVowel = vowel;
        }

        if (w.Length > 2 && w.EndsWith("e") && !w.EndsWith("le") && count > 1)
            count--;

        return Mathf.Max(1, count);
    }

    float[] BuildSyllable(VoiceParams p)
    {
        float rate = p.pitch * (1f + Random.Range(-p.variation, p.variation));
        float step = rate * clipRate / sampleRate;
        int count = Mathf.Max(1, Mathf.FloorToInt((clipData.Length - 1) / step));

        float[] result = new float[count];

        for (int i = 0; i < count; i++)
        {
            float pos = i * step;
            int a = (int)pos;
            result[i] = Mathf.Lerp(clipData[a], clipData[a + 1], pos - a);
        }

        return result;
    }

    //load sound into memory + mix down
    void LoadClip()
    {
        loadedClip = syllableSound;
        clipData = null;

        if (syllableSound == null) return;

        if (syllableSound.loadState != AudioDataLoadState.Loaded)
            syllableSound.LoadAudioData();

        int channels = syllableSound.channels;
        float[] raw = new float[syllableSound.samples * channels];

        if (!syllableSound.GetData(raw, 0) || syllableSound.samples < 2)
        {
            Debug.LogWarning("Couldn't read " + syllableSound.name)
            return;
        }

        clipData = new float[syllableSound.samples];

        for (int i = 0; i < clipData.Length; i++)
        {
            float sum = 0f;
            for (int c = 0; c < channels; c++)
                sum += raw[i * channels + c];
            clipData[i] = sum / channels;
        }

        clipRate = syllableSound.frequency;
    }
}
```

### Movement
Created some basic player movement and integrated animation created by the artist on the project.

