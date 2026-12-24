---
title: Godot Shader Implementation
engine: Godot
languages: [GDShader]
tools: [Blender, MTree]
order: 1
image: /images/godot-shader/godotrees.jpg
gif: /images/godot-shader/trees.gif
---

A Godot project implementing toon shaders and programatically making grass and trees. The trees were made using MTree in Blender and use icospheres in layers to create the surface for the leaves to spawn onto. The leaves and grass are billboarded to the camera and are flat images. Perlin noise is used to randomize the texture of the grass and clouds.

Implementation derived from [@Dylearn](https://www.youtube.com/@Dylearn)

## Sub header

<div class="text-image" markdown="1">
![Icosphere](/images/godot-shader/trees-icosphere.jpg)