# CalTracker AI 🍏🤖

CalTracker AI is a smart, fully personalized React Native mobile app that uses Generative AI to track calories, break down macros, and act as your personal nutritionist.

## ✨ Key Features

* **Custom Onboarding Engine:** Dynamically calculates daily calorie and macro goals based on the user's weight, activity level, and personal goals (Lose, Maintain, Build).
* **AI Food Scanner:** Snap a picture of your food, and the app uses Google's Gemini AI model to instantly recognize the meal and calculate exact Calories, Protein, Carbs, and Fat.
* **AI Meal Coach:** A generative AI assistant that analyzes your *remaining* daily macros and suggests 3 customized meals to help you hit your exact goals.
* **Animated Macro Rings:** Apple Fitness-style interactive SVG rings that fill up in real-time as you log food.
* **Smart History & Streak Tracker:** A 7-day interactive bar chart with gamified streak tracking and color-coded goal completion indicators.
* **Interactive Water Tracker:** A quick-tap water logging system built right into the home screen.

## 🛠️ Tech Stack

* **Frontend:** React Native, Expo
* **AI Integration:** Google Gemini 2.5 Flash API
* **Local Storage:** AsyncStorage (Fully functional offline/local profile)
* **UI/Visuals:** React Native SVG, Animated API

## 🚀 Getting Started

Follow these steps to run the app locally on your machine.

### 1. Clone the repository
\`\`\`bash
git clone https://github.com/YOUR_USERNAME/CalTracker-AI.git
cd CalTracker-AI
\`\`\`

### 2. Install dependencies
\`\`\`bash
npm install
\`\`\`

### 3. Add your API Key
Create a `.env` file in the root directory of the project and add your Google Gemini API key:
\`\`\`env
EXPO_PUBLIC_GEMINI_KEY=your_gemini_api_key_here
\`\`\`

### 4. Run the app
\`\`\`bash
npx expo start
\`\`\`
Download the **Expo Go** app on your iOS or Android device and scan the QR code in the terminal to view the app live!

## 📱 Screenshots & Demo
*(Add a link to your Loom video or upload screenshots here!)*
