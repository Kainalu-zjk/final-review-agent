---
name: Final Review Workspace
description: Evidence-first exam preparation workspace for university students
colors:
  primary: "oklch(0.50 0.16 280)"
  primary-hover: "oklch(0.44 0.15 280)"
  accent: "oklch(0.62 0.14 225)"
  background: "oklch(1 0 0)"
  surface: "oklch(0.97 0.006 280)"
  ink: "oklch(0.20 0.025 280)"
  muted: "oklch(0.47 0.025 280)"
  border: "oklch(0.88 0.012 280)"
  success: "oklch(0.55 0.13 150)"
  warning: "oklch(0.68 0.14 75)"
  danger: "oklch(0.55 0.17 25)"
typography:
  headline:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 650
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 550
    lineHeight: 1.4
rounded:
  sm: "6px"
  md: "10px"
  lg: "14px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.background}"
    rounded: "{rounded.sm}"
    padding: "10px 16px"
  input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "10px 12px"
---

# Design System: Final Review Workspace

## Overview

**Creative North Star: "The Focused Study Desk"**

The interface should feel like a carefully organized desk under clear daylight: the source material stays within reach, the active learning task has priority, and every status is legible without decoration. It is a restrained product surface, not a marketing page and not an AI spectacle.

Desktop composition is structurally split between evidence and action. Mobile composition preserves the learning task and moves evidence into an accessible drawer. Motion communicates state in 150–220 ms and disappears under reduced-motion preferences.

**Key Characteristics:**

- Evidence and citations remain spatially connected to answers.
- Dense information uses hierarchy and whitespace rather than nested cards.
- Indigo is rare and functional: primary action, current mode, focus.
- Standard controls and predictable states reduce cognitive load.

## Colors

The palette uses literal white and cool near-neutrals, anchored by a measured indigo and a distinct cyan-blue accent.

### Primary

- **Study Indigo:** primary actions, selected modes, focus and active progress.

### Secondary

- **Reference Blue:** links, citations and informational status.

### Neutral

- **Clear White:** application background and reading surface.
- **Cool Worksheet:** toolbars, side panels and quiet selected regions.
- **Ink Violet:** primary text, slightly aligned to the brand hue.
- **Quiet Graphite:** secondary text that remains readable.

### Named Rules

**The Evidence Color Rule.** Reference Blue belongs to citations and navigational evidence; never use it as arbitrary decoration.

**The Ten Percent Rule.** Saturated colors occupy no more than ten percent of a normal workspace screen.

## Typography

**Display Font:** Geist with system sans fallback  
**Body Font:** Geist with system sans fallback  
**Label/Mono Font:** Geist Mono for identifiers, file metadata and technical status only

**Character:** compact, contemporary and neutral enough to disappear into the study task.

### Hierarchy

- **Headline** (650, 1.5rem, 1.25): course and primary panel headings.
- **Title** (600, 1rem, 1.4): document sections, question headings and modes.
- **Body** (400, 0.9375rem, 1.6): reading and explanations; prose max width 72ch.
- **Label** (550, 0.8125rem, 1.4): controls, metadata and status.

### Named Rules

**The Reading First Rule.** Uploaded material and explanations never use tiny dashboard typography; sustained reading starts at 15px.

## Elevation

The system is flat by default. Depth comes from tonal surface changes and dividers. A compact shadow may appear only for a drawer, popover or dragged item; cards at rest do not combine borders with wide shadows.

### Named Rules

**The Flat Desk Rule.** Content panels remain flat at rest; elevation communicates temporary layering, never importance.

## Components

### Buttons

- **Shape:** gently squared corners (6px).
- **Primary:** Study Indigo with white text and 10px × 16px padding.
- **Hover / Focus:** darker indigo on hover; a two-pixel visible focus ring offset from the control.
- **Secondary / Ghost:** neutral surface or transparent background with Ink Violet text.

### Chips

- **Style:** compact 6px corners, quiet surface, no full-pill treatment except transient status tags.
- **State:** selected chips use a pale indigo surface plus icon/check, never color alone.

### Cards / Containers

- **Corner Style:** 10–14px only for true grouped containers.
- **Background:** white or Cool Worksheet.
- **Shadow Strategy:** none at rest.
- **Border:** one-pixel neutral divider where grouping needs a boundary.
- **Internal Padding:** 16–24px according to density.

### Inputs / Fields

- **Style:** white surface, one-pixel neutral border, 6px corners.
- **Focus:** indigo border and visible focus ring.
- **Error / Disabled:** semantic icon and text accompany color; disabled controls retain readable contrast.

### Navigation

Mode tabs use familiar segmented navigation with clear selected state. Desktop keeps course context in the top bar; mobile uses a standard sheet for the document pane.

## Do's and Don'ts

### Do:

- **Do** preserve the 44/56 evidence-to-action split on wide screens.
- **Do** provide loading skeletons, instructive empty states and actionable failure messages.
- **Do** use literal labels such as “资料预览”“问答助手”“AI 题库”“错题本”.
- **Do** support keyboard navigation, visible focus and reduced motion.

### Don't:

- **Don't** use purple gradients, glowing glass panels or other “AI 工具” visual套路.
- **Don't** build a SaaS dashboard from repeated identical cards.
- **Don't** use decorative motion, exaggerated rounding or unrelated illustrations.
- **Don't** use warm beige, paper textures or hand-drawn styling to simulate a study atmosphere.
- **Don't** use colored side-stripe borders, gradient text or decorative grid backgrounds.
