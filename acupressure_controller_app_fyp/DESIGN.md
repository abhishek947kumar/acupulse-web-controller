---
name: AcuPulse Medical System
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#3f484c'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#6f787d'
  outline-variant: '#bec8cd'
  surface-tint: '#006781'
  primary: '#005a71'
  on-primary: '#ffffff'
  primary-container: '#0e7490'
  on-primary-container: '#d3f1ff'
  inverse-primary: '#81d1f0'
  secondary: '#006b5f'
  on-secondary: '#ffffff'
  secondary-container: '#62fae3'
  on-secondary-container: '#007165'
  tertiary: '#764900'
  on-tertiary: '#ffffff'
  tertiary-container: '#965f00'
  on-tertiary-container: '#ffe9d4'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#b9eaff'
  primary-fixed-dim: '#81d1f0'
  on-primary-fixed: '#001f29'
  on-primary-fixed-variant: '#004d62'
  secondary-fixed: '#62fae3'
  secondary-fixed-dim: '#3cddc7'
  on-secondary-fixed: '#00201c'
  on-secondary-fixed-variant: '#005047'
  tertiary-fixed: '#ffddb8'
  tertiary-fixed-dim: '#ffb95f'
  on-tertiary-fixed: '#2a1700'
  on-tertiary-fixed-variant: '#653e00'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-md-mobile:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-caps:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '700'
    lineHeight: 16px
    letterSpacing: 0.05em
  therapy-value:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '300'
    lineHeight: 48px
    letterSpacing: -0.04em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 8px
  container-margin: 24px
  gutter: 16px
  stack-sm: 12px
  stack-md: 24px
  stack-lg: 48px
---

## Brand & Style

The design system is anchored in the concept of **Calm Efficacy**. Given the sensitive nature of depression treatment, the interface avoids alarmist or clinical aesthetics in favor of a serene, supportive environment. It positions the technology as a quiet companion rather than a demanding medical device.

The visual style is **Modern Minimalist**. It utilizes generous whitespace to minimize cognitive load, ensuring that users—who may be experiencing mental fatigue—can navigate the application with zero friction. The interaction model is inspired by tactile reassurance, using soft depth and clear feedback to foster a sense of control and empowerment. 

The mood is professional and sober, emphasizing reliability through precise typography and a stable, high-contrast color palette.

## Colors

The palette is rooted in a spectrum of soft teals and deep blues to evoke serenity and medical trust. 

- **Primary (Cyan-900):** Used for primary actions and brand presence. It provides the necessary contrast for accessibility.
- **Secondary (Teal-400):** Used for therapy indicators and "Active" states, representing healing and flow.
- **Neutral (Slate):** A balanced gray-blue scale that avoids the harshness of pure black, maintaining a "sober" tone.
- **Status Tones:** Colors are strictly functional. Green indicates a successful Bluetooth connection to the footwear, while Amber and Red are reserved for battery alerts and hardware errors respectively.

All color combinations must meet WCAG 2.1 AA standards for contrast to ensure readability for users with varying visual needs.

## Typography

The design system uses **Inter** exclusively to maintain a systematic, utilitarian, and clean appearance. 

- **Display & Headlines:** Use tighter letter spacing and semi-bold weights to create a sense of hierarchy and authority.
- **Body Text:** Set with generous line height (1.5x) to prevent text crowding, making it easier for patients to digest instructions.
- **Therapy Value:** A specialized large-scale, light-weight style used specifically for displaying vibration intensity or session countdowns, emphasizing the "Pulse" of the treatment.
- **Labels:** Uppercase labels are used sparingly for category headers and status tags to provide clear structural anchors.

## Layout & Spacing

This design system utilizes a **Fixed Grid** model optimized for handheld mobile devices. 

- **Grid:** A 4-column grid for mobile with 24px outer margins to "push" content inward, creating a focused, breathable center column.
- **Rhythm:** An 8px linear scale governs all padding and margins. 
- **Hierarchy:** Elements related to the "Current Session" are given 48px of vertical clearance (stack-lg) to distinguish them from settings and historical data.
- **Touch Targets:** All interactive elements maintain a minimum hit area of 48x48px to accommodate users who may have reduced dexterity or hand tremors.

## Elevation & Depth

To maintain a "Modern" and "Professional" feel, depth is conveyed through **Tonal Layers** supplemented by **Ambient Shadows**.

1.  **Background (Level 0):** A soft off-white (#F8FAFB) that reduces screen glare.
2.  **Surface (Level 1):** Pure white cards with an extremely soft, diffused shadow (10% opacity, 12px blur, 4px Y-offset). This level is used for primary navigation and information modules.
3.  **Active Overlay (Level 2):** Used for modal dialogs or "Session in Progress" sheets. These use a slightly higher shadow elevation to suggest they are "closer" to the user, demanding focus without causing anxiety.

The system avoids heavy borders, relying instead on subtle value shifts between grays to define boundaries.

## Shapes

The shape language is consistently **Rounded**. This choice softens the "medical" edge of the application, making the technology feel more organic and approachable.

- **Standard Components:** Buttons and input fields use a 0.5rem (8px) radius.
- **Cards:** Large containers use a 1rem (16px) radius to create a distinct, friendly container for health data.
- **Therapy Indicators:** The "Sole" visualization and vibration intensity circles use perfectly circular (pill-shaped) geometry to represent the continuous nature of acupressure.

## Components

### Therapy Controls
- **Intensity Slider:** A thick, custom-track slider using the Secondary color. The thumb is large (32px) for easy manipulation.
- **Pulse Indicator:** A concentric ring animation around the "Sole" icon that expands and fades in sync with the physical vibration of the smart shoes.

### Status Indicators
- **Connection Badge:** A small dot + text label. Pulsing Green for "Connecting," Solid Green for "Active," and Red for "Action Required."
- **Battery Meter:** A horizontal segment-based indicator. When below 15%, the primary color shifts to Tertiary (Amber) to signal a need for charging before the next session.

### Buttons & Inputs
- **Primary Action:** High-contrast Teal background with White text. Used for "Start Session."
- **Secondary Action:** Ghost buttons with an 800-weight Teal outline. Used for "Pause" or "View Logs."
- **Input Fields:** Bottom-aligned labels with a clean underline that transforms into a solid Teal border on focus.

### Activity Cards
- **Sole Status Card:** A specialized card that mirrors the left/right foot. It uses color fills (Teal gradients) to show which areas of the foot are currently receiving acupressure.
