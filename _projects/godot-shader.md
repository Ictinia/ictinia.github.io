---
title: Godot Shader Implementation
engine: Godot
languages: [GDShader]
tools: [Blender, MTree]
order: 1
image: /images/godot-shader/godotrees.jpg
gif: /images/godot-shader/trees.gif
---

A Godot project implementing toon shaders and programatically generating grass and trees. The trees were made using MTree in Blender and use icospheres in layers to create the surface for the leaves to spawn onto. The leaves and grass are billboarded to the camera and are flat images. Perlin noise is used to randomize the texture of the grass and clouds.

Implementation derived from [@Dylearn](https://www.youtube.com/@Dylearn)

<div class="text-image" markdown="1">
![Icosphere](/images/godot-shader/trees-icosphere.jpg)
```cpp
`shader_type spatial;
render_mode depth_prepass_alpha, depth_draw_opaque, cull_disabled;

#include "res://Shaders/clouds.gdshaderinc"

group_uniforms colours_and_textures;
uniform sampler2D albedo_texture : source_color, filter_nearest; // Sprite for main grass quad
uniform vec4 albedo1 : source_color = vec4(1.0f); // Colour for main grass quad
uniform float alpha_scissor : hint_range(0.0, 1.0) = 0.5;

group_uniforms lighting;
uniform int cuts : hint_range(1, 8) = 3; // Number of lighting cuts in toon shader
uniform float wrap : hint_range(-2.0f, 2.0f) = 0.0f; // Bias lighting
uniform float steepness : hint_range(1.0f, 8.0f) = 1.0f; // Steepness of lighting
uniform float threshold_gradient_size = 0.2; // Hybrid toon shading control (set to 0 for standard toon shading)

group_uniforms sway;
uniform float sway_angle : hint_range(-2.0f, 2.0f) = 1.2f; 
uniform float sway_speed : hint_range(-2.0f, 2.0f) = 0.6f; 
uniform float leaf_height = 1.0;

varying float instance_id;
varying float id_seed1;
varying float id_seed2;
varying vec3 model_origin;
varying vec3 object_origin;
varying vec3 world_pos;

float random(float n) {
  return fract(sin(n * 12.9898) * 43758.5453);
}

void vertex() {
  instance_id = float(INSTANCE_ID);
  // Generate random numbers for accent leaves based on instance ID
  id_seed1 = random(instance_id);
  id_seed2 = random(instance_id + PI);
  // Get vertex world position
  world_pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
  // Find origin of each quad of grass in world-space
  object_origin = (MODEL_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  
  //sway
  float sway = sin((TIME + id_seed1) * sway_speed * 2.0 * PI) * radians(sway_angle);
  
  vec3 pivot = vec3(0.0, leaf_height * 0.5, 0.0); // Top edge of the quad
  vec3 pos = VERTEX - pivot;  
  
  mat2 rot = mat2(vec2(cos(sway), sin(sway)), vec2(-sin(sway), cos(sway)));
  pos.xy = rot * pos.xy;                          // Rotate around Z

  VERTEX = pos + pivot; 
  
  mat4 modified_model_view = VIEW_MATRIX * mat4(
    vec4(INV_VIEW_MATRIX[0].xyz, 0.0),
    vec4(INV_VIEW_MATRIX[1].xyz, 0.0),
    vec4(INV_VIEW_MATRIX[2].xyz, 0.0),
    MODEL_MATRIX[3]
  );

  // Save model origin for lighting
  model_origin = (MODELVIEW_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  MODELVIEW_MATRIX = modified_model_view;
}

void fragment() {
  if (!FRONT_FACING) {
    NORMAL = -NORMAL;
  }
  vec4 albedo_tex = texture(albedo_texture, UV);
  ALBEDO = albedo1.rgb * albedo_tex.rgb;

  LIGHT_VERTEX = model_origin;
  ALPHA = albedo_tex.a;
  ALPHA_SCISSOR_THRESHOLD = alpha_scissor;
  //ALBEDO = vec3(UV.y);
}

void light() {
  // Diffuse lighting.
  float NdotL = dot(NORMAL, LIGHT);
  float diffuse_amount = NdotL + (ATTENUATION - 1.0) + wrap;
  diffuse_amount *= steepness;

  // Toon Shading
  float cuts_inv = 1.0f / float(cuts);
  float cut = cuts_inv; // single cut width
  float original_index = ceil(diffuse_amount * float(cuts));   // ceil(diffuse * cuts)
  float original_stepped = clamp(original_index * cut, 0.0, 1.0);
  float diffuse_stepped = clamp(diffuse_amount + mod(1.0f - diffuse_amount, cuts_inv), 0.0f, 1.0f);

  // Hybrid Toon Shading
  if (threshold_gradient_size > 0.0) {
    // Find nearest threshold (k * cut). We use rounding so the threshold chosen is the boundary that the original hard-step used around this value.
    float nearest_k = floor(diffuse_amount / cut + 0.5); // round to nearest integer
    float threshold = nearest_k * cut;

    // Do not create gradients at the global edges (threshold==0 or threshold==1)
    if (nearest_k >= 0.0 && nearest_k <= float(cuts)) {
      float halfWidth = 0.5 * cut * threshold_gradient_size;

      // Clamp gradient low/high so they stay inside 0 to 1
      float low  = max(0.0, threshold - halfWidth);
      float high = min(1.0, threshold + halfWidth);

      float blend = 0.0;
      if (high > low) {
        blend = smoothstep(low, high, diffuse_amount);
      } else {
        blend = step(threshold, diffuse_amount);
      }
      // define which cut colours/lighting you take for upper and lower boundary
      float leftValue  = threshold;
      float rightValue = min(threshold + (cut * 1.0), 1.0);
      diffuse_stepped = mix(leftValue, rightValue, blend);
      diffuse_stepped = clamp(diffuse_stepped, 0.0, 1.0);
    } else {
      diffuse_stepped = original_stepped;
    }
  }
  // Apply diffuse result to different styles.
  vec3 diffuse = ALBEDO.rgb * LIGHT_COLOR / PI;
  diffuse *= diffuse_stepped;
  DIFFUSE_LIGHT = max(DIFFUSE_LIGHT, diffuse);
```