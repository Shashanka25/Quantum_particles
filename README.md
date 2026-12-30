# Quantum Particles

An interactive, hand-controlled 3D particle system built with Three.js and MediaPipe. Experience real-time physics, dynamic shapes, and stunning visual effects controlled entirely by your hand gestures or mouse.

## 🌟 Features

- **Real-Time Hand Tracking:** Uses Google's MediaPipe to track hand movements through your webcam.
- **Dynamic Particle Physics:** Thousands of particles reacting to force fields, vortices, and collisions.
- **Multiple Behavior Modes:**
  - **Morph:** Particles smoothly transition between complex 3D shapes (Heart, Flower, Saturn, DNA Helix, etc.).
  - **Repel:** Particles avoid your hand/cursor, creating interactive force fields.
  - **Vortex:** Swirling gravitational pull towards your gestures.
  - **Flock:** Particles swarm and follow your movements like a flock of birds.
- **Visual Themes:** Choose from stunning preset palettes including Cyberpunk, Bio-Lumi, Matrix, and Solar Flare.
- **Post-Processing Effects:** High-quality bloom and glow effects powered by Three.js post-processing.
- **Interactive Gestures:**
  - 🖐️ **Move:** Guide particles or interact with physics.
  - 🤏 **Pinch:** Scale up or zoom into shapes.
  - ✊ **Fist/Click:** Scatter and explode the particles instantly.
- **Utilities:** Take snapshots of your creations or hide the UI for a cinematic experience.

## 🚀 Tech Stack

- **HTML5 / CSS3 / JavaScript (ES6+)**
- **[Three.js](https://threejs.org/):** Core 3D rendering and particle management.
- **[MediaPipe Hands](https://developers.google.com/mediapipe/solutions/vision/hand_landmarker):** Machine learning model for hand tracking.
- **[Vite](https://vitejs.dev/):** Next-generation frontend tooling for fast development and building.

## 🛠️ Installation & Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Shashanka25/Quantum_particles.git
   cd Quantum_particles
   ```

2. **Install dependencies:**
   Make sure you have [Node.js](https://nodejs.org/) 20.19 or newer installed, then run:
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev        # or .\start.ps1 on Windows
   ```

4. **Open in browser:**
   Navigate to the URL provided by Vite (usually `http://localhost:5173`).
   *Note: Hand tracking needs permission to use your webcam. Without it, the mouse or a finger on a touch screen takes over.*

## 🎮 Controls

- **Webcam:** Show your hand to the camera to take control.
- **Mouse:** If no hand is detected, you can use your mouse cursor to interact with the particles. Click to trigger the scatter effect.
- **UI Panel:** Use the sidebar to switch themes, modes, shapes, and access utilities.
- **Hide UI:** Press `H` or `Esc`, or double-click, to bring the panel back.

## 📜 License

This project is open-source and available under the MIT License.
