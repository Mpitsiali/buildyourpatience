# Build Your Patience ⏳

A minimalist web application that teaches patience and delayed gratification through slow, deliberate counting paired with beautiful, calming animations.

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Vanilla JS](https://img.shields.io/badge/vanilla-JavaScript-yellow)

**▶ Try it live: https://mpitsiali.github.io/buildyourpatience/**

---

## 🎯 What is This?

In a world of instant gratification, **Build Your Patience** is a deliberate exercise in waiting. Choose a target count (100 to 99,999), press start, and watch as the counter slowly increments with random delays between 100-300ms.

While you wait, enjoy one of three beautifully crafted animations that evolve with your progress:
- 🌱 **Grass** - Watch a meadow sprout, mature and sway in the wind
- ⏳ **Hourglass** - See sand drain through the neck and pile up below
- 🕯️ **Candle** - Watch a candle burn down, drip and finally go out

Perfect for:
- Practicing mindfulness and meditation
- Teaching children delayed gratification
- Breaking the habit of constant stimulation
- Focus training for ADHD management
- A unique, calming screen break

---

## ✨ Features

### Core Functionality
- **Customizable Difficulty Levels**: Easy (100), Medium (500), Hard (999), Extreme (2500), or custom count
- **Three Unique Animations**: Each with realistic lighting, materials and natural motion
- **Progress Tracking**: Visual progress bar and elapsed time counter
- **Perfect Synchronization**: Animations match counter progress exactly
- **Responsive Design**: Works beautifully on desktop and mobile
- **Dark Mode**: Every animation adapts; in dark mode the candle and moonlight light the scene

### Technical Highlights
- Pure vanilla JavaScript (no frameworks)
- Object-oriented animation system
- WebGL fragment shaders and Canvas 2D, with zero libraries
- Progress-based synchronization
- Clean, maintainable codebase

---

## 🚀 Quick Start

### Run Locally

1. Clone or download this repository
2. Open `index.html` in any modern browser
   ```bash
   # macOS
   open index.html

   # Windows
   start index.html

   # Linux
   xdg-open index.html
   ```

That's it! No build process, no dependencies, no installation required.

### Or Use a Local Server

```bash
# Python 3
python3 -m http.server 8000

# Node.js (with http-server)
npx http-server

# Then visit http://localhost:8000
```

---

## 🎨 Animations

### 1. Grass Growing 🌱

A Canvas 2D meadow of about 320 hand-shaped blades.

**Details:**
- Tapered, curved blades in three depth layers; distant layers fade into the background
- Each blade sprouts at its own moment and turns from fresh yellow-green to deep green as it matures
- Gentle sway plus gusts of wind that roll across the field
- Warm light builds as you progress; in dark mode it's a moonlit field where fireflies appear one by one
- A new random field every session

**Best for:** Long sessions, meditative watching

---

### 2. Hourglass ⏳

A WebGL shader hourglass in a turned wooden frame.

**Details:**
- Sand levels are calculated from the real volume of the glass, so the top drains and the bottom fills at a believable rate
- A funnel forms in the top sand; a cone builds under the stream
- The stream falls in when you start, breaks up near the end, and the last grains fall out at 100%
- Glass highlights, wooden posts and plates with grain

**Best for:** Traditional patience building, classic aesthetic

---

### 3. Candle Melting 🕯️

A WebGL shader candle on a brass dish.

**Details:**
- Flame flickers and sways naturally (noise-driven, never a visible loop) and its glow lights the scene
- Wax glows from inside near the flame, with a melted pool on top
- Random drips run down the side each session and are consumed as the candle burns down
- Wax puddles and spreads on the dish
- At 100% the flame goes out, leaving a glowing wick and a wisp of smoke

**Best for:** Cozy atmosphere, evening use

---

## 📁 Project Structure

```
buildyourpatience/
├── index.html              # Main HTML structure
├── styles.css              # Global styles and layout
├── script.js               # Core application logic
│
├── animations/
│   ├── base.js            # Abstract base class for all animations
│   ├── manager.js         # Animation lifecycle manager
│   ├── gl.js              # Tiny WebGL helper for shader animations
│   ├── grass.js           # Grass growing animation (Canvas 2D)
│   ├── hourglass.js       # Hourglass sand flow animation (WebGL shader)
│   └── candle.js          # Candle melting animation (WebGL shader)
│
├── ANIMATIONS_PLAN.md     # Animation work tracker
├── CLAUDE.md              # Developer documentation for AI assistance
├── MONETIZATION.md        # Monetization strategy guide
└── README.md              # This file
```

---

## 🛠️ How It Works

### The Counter Logic

```javascript
function incrementCounter() {
    if (count < targetCount) {
        count++;
        updateDisplay();

        // Random delay between 100-300ms
        const delay = Math.random() * 200 + 100;
        setTimeout(incrementCounter, delay);
    } else {
        // Auto-reset after 3 seconds
        setTimeout(reset, 3000);
    }
}
```

The randomness is intentional - it prevents users from predicting completion time, forcing genuine patience.

### Animation Synchronization

All animations sync perfectly with the counter using **progress-based updates**:

```javascript
// Calculate progress (0 to 1)
const progress = count / targetCount;

// Update animation
animationManager.update(count, targetCount);

// In each animation class:
update(progress) {
    // Example: the candle's height is passed to its shader every frame
    this.progress = progress; // 0..1 -> candle top = mix(maxHeight, minHeight, progress)
}
```

This ensures animations complete exactly when the counter does, regardless of random delays.

### Animation Architecture

All animations extend a base class:

```javascript
class BaseAnimation {
    init()           // Initialize (called once)
    update(progress) // Update state (0-1 progress)
    render()         // Render current frame
    reset()          // Reset to initial state
    cleanup()        // Remove DOM elements
}
```

The AnimationManager handles:
- Animation registration
- Switching between animations
- Cleanup of previous animation
- Canvas lifecycle management (drawn at device resolution for sharp retina output)

Shader animations (candle, hourglass) create their own WebGL canvas through `ShaderLayer` in `animations/gl.js`, a ~90-line helper that draws one full-screen fragment shader and sets its uniforms. No graphics library is used.

---

## 🎯 Use Cases

### 1. Personal Mindfulness Practice
Start your day with a 5-minute patience session. Use the grass animation and focus on each blade growing.

### 2. Teaching Children
Help kids understand delayed gratification. Set a low count (100) and reward completion. Gradually increase difficulty.

### 3. Therapy Sessions
Therapists can use this tool for:
- Anxiety management (focus on breathing during count)
- ADHD patience building
- Impulse control training

### 4. Productivity Breaks
Replace doomscrolling with intentional waiting. Use between work sessions as a reset.

### 5. Classroom Tool
Teachers can use the extreme mode (2500) during group work to manage time and teach patience.

---

## 🎨 Design Philosophy

### Minimalism
- Muted color palette (#f5f5f0 backgrounds, #666-#999 grays)
- Monospace font (Courier New) for technical, honest feel
- No unnecessary elements or distractions
- Calm, meditative aesthetic

### Unpredictability
- Random delays (100-300ms) prevent gaming the system
- Forces genuine patience, not just waiting
- Mirrors real life where patience is required without knowing the endpoint

### Visual Feedback
- Animations provide engaging feedback without being distracting
- Progress bar gives tangible sense of advancement
- Elapsed time adds accountability

---

## 🔧 Customization

### Adding a New Animation

1. **Create the animation file:**
   ```javascript
   // animations/my-animation.js
   class MyAnimation extends BaseAnimation {
       init() {
           // Set up your animation
       }

       update(progress) {
           // Update based on progress (0-1)
       }

       render() {
           // Draw current frame
       }

       cleanup() {
           // Remove DOM elements
       }
   }
   ```

2. **Register in script.js:**
   ```javascript
   animationManager.registerAnimation('my-animation', MyAnimation);
   ```

3. **Add button in index.html:**
   ```html
   <button class="animation-btn" data-animation="my-animation">
       🎨 MY ANIMATION
   </button>
   ```

4. **Include script:**
   ```html
   <script src="animations/my-animation.js"></script>
   ```

See `CLAUDE.md` for detailed guidelines on animation design.

---

## 🌍 Browser Compatibility

| Browser | Support |
|---------|---------|
| Chrome  | ✅ Full |
| Firefox | ✅ Full |
| Safari  | ✅ Full |
| Edge    | ✅ Full |
| Mobile  | ✅ Full |

The candle and hourglass need WebGL, which every modern desktop and mobile browser supports.

---

## 📊 Technical Specifications

### Performance Metrics
- **First Paint:** < 100ms
- **Interactive:** < 200ms
- **Animation FPS:** 60fps (GPU shaders for candle and hourglass, Canvas 2D for grass)
- **Bundle Size:** ~66KB (uncompressed, all source)
- **Dependencies:** 0

### Accessibility
- Keyboard navigable (tab through controls)
- Semantic HTML structure
- High contrast mode compatible
- Screen reader friendly labels

---

## 💡 Tips for Best Experience

1. **Start Small**: Begin with Easy (100) to understand the concept
2. **Choose Your Animation**: Each has a different vibe - experiment!
3. **Minimize Distractions**: Close other tabs, silence notifications
4. **Focus on Breathing**: Use the count as a meditation anchor
5. **Don't Watch the Clock**: Let the elapsed time surprise you
6. **Progressive Challenge**: Increase difficulty as your patience improves

---

## 🤝 Contributing

This project is open to contributions! Areas where help is appreciated:

### New Animations
- Seasonal themes (falling leaves, snow, blooms)
- Space themes (planet orbit, star formation)
- Water themes (rain, waves, rivers)
- Abstract themes (fractals, geometric patterns)

### Enhancements
- Sound effects (optional toggle)
- Achievement system
- Progress persistence (localStorage)
- Additional difficulty presets
- Keyboard shortcuts

### Guidelines
- Maintain minimalist aesthetic
- Keep animations smooth (60fps)
- Test on mobile devices
- Document your code
- Follow existing code style

**To contribute:**
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

---

## 📄 License

MIT License

Copyright (c) 2025 Build Your Patience

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

---

## 🚀 Roadmap

### Version 1.1 (Planned)
- [ ] Sound effects (with toggle)
- [x] Dark mode
- [x] Animations v2: shader candle and hourglass, layered grass
- [ ] Progress persistence
- [ ] Additional animation: Water Filling Jar

### Version 2.0 (Future)
- [ ] Browser extension (Chrome, Firefox)
- [ ] Premium animation packs
- [ ] API for third-party integration
- [ ] Multi-language support

See `MONETIZATION.md` for detailed future plans.

---

## 🙏 Acknowledgments

**Inspiration:**
- The Marshmallow Test (Stanford psychology experiment)
- Mindfulness and meditation practices
- The slow movement and digital minimalism philosophy

**Technical Inspiration:**
- Signed-distance-field and noise techniques from the shader art community
- Canvas optimization strategies from MDN documentation
- Progress-based animation sync inspired by game development patterns

---

## 📞 Contact & Support

- **Issues:** [GitHub Issues](https://github.com/Mpitsiali/buildyourpatience/issues)
- **Discussions:** [GitHub Discussions](https://github.com/Mpitsiali/buildyourpatience/discussions)
- **Email:** support@buildyourpatience.com (if monetized)

---

## 📚 Further Reading

- `CLAUDE.md` - Detailed developer documentation
- `MONETIZATION.md` - Monetization strategies and business plan
- `animations/` - Source code for each animation

---

**Built with patience, for patience.** ⏳

*Last updated: December 2026*
