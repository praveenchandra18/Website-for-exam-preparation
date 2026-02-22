const setupScreen = document.getElementById("setupScreen");
    const quizScreen = document.getElementById("quizScreen");
    const resultScreen = document.getElementById("resultScreen");

    const jsonInput = document.getElementById("jsonInput");
    const startBtn = document.getElementById("startBtn");
    const copyPromptBtn = document.getElementById("copyPromptBtn");
    const questionCountInput = document.getElementById("questionCountInput");
    const topicInput = document.getElementById("topicInput");
    const difficultyInput = document.getElementById("difficultyInput");
    const statusMsg = document.getElementById("statusMsg");

    const questionCounter = document.getElementById("questionCounter");
    const attemptedCounter = document.getElementById("attemptedCounter");
    const unattemptedCounter = document.getElementById("unattemptedCounter");
    const reviewCounter = document.getElementById("reviewCounter");
    const progressFill = document.getElementById("progressFill");
    const questionText = document.getElementById("questionText");
    const optionsList = document.getElementById("optionsList");
    const questionPalette = document.getElementById("questionPalette");

    const attemptedSummary = document.getElementById("attemptedSummary");
    const unattemptedSummary = document.getElementById("unattemptedSummary");
    const reviewSummary = document.getElementById("reviewSummary");

    const prevBtn = document.getElementById("prevBtn");
    const nextBtn = document.getElementById("nextBtn");
    const markReviewBtn = document.getElementById("markReviewBtn");
    const submitBtn = document.getElementById("submitBtn");

    const scoreLine = document.getElementById("scoreLine");
    const percentageLine = document.getElementById("percentageLine");
    const questionResultList = document.getElementById("questionResultList");
    const newTestBtn = document.getElementById("newTestBtn");

    let questions = [];
    let currentIndex = 0;
    let userAnswers = [];
    let reviewFlags = [];
    let testSubmitted = false;

    startBtn.addEventListener("click", () => {
      const parsed = parseQuestions(jsonInput.value);
      if (!parsed.valid) {
        setStatus(parsed.message, "error");
        return;
      }

      questions = parsed.questions;
      currentIndex = 0;
      userAnswers = new Array(questions.length).fill(null);
      reviewFlags = new Array(questions.length).fill(false);
      testSubmitted = false;

      setupScreen.style.display = "none";
      resultScreen.style.display = "none";
      quizScreen.style.display = "block";

      renderQuestion();
      setStatus("", "");
    });

    copyPromptBtn.addEventListener("click", async () => {
      const count = Number.parseInt(questionCountInput.value, 10);
      const topic = topicInput.value.trim();
      const difficulty = difficultyInput.value;

      if (!Number.isInteger(count) || count <= 0) {
        setStatus("No of questions must be a positive integer.", "error");
        return;
      }

      if (topic.length === 0) {
        setStatus("Topic is required.", "error");
        return;
      }

      const prompt = buildPromptText(count, topic, difficulty);

      try {
        await navigator.clipboard.writeText(prompt);
        setStatus("Prompt copied to clipboard.", "ok");
      } catch {
        setStatus("Could not copy prompt. Please copy manually.", "error");
      }
    });

    prevBtn.addEventListener("click", () => {
      if (currentIndex > 0) {
        currentIndex -= 1;
        renderQuestion();
      }
    });

    nextBtn.addEventListener("click", () => {
      if (currentIndex < questions.length - 1) {
        currentIndex += 1;
        renderQuestion();
      }
    });

    markReviewBtn.addEventListener("click", () => {
      if (testSubmitted) {
        return;
      }

      reviewFlags[currentIndex] = !reviewFlags[currentIndex];
      renderQuestion();
    });

    submitBtn.addEventListener("click", () => {
      if (testSubmitted) {
        return;
      }

      testSubmitted = true;
      showResultScreen();
    });

    newTestBtn.addEventListener("click", () => {
      quizScreen.style.display = "none";
      resultScreen.style.display = "none";
      setupScreen.style.display = "block";
    });

    function parseQuestions(raw) {
      let data;
      try {
        data = JSON.parse(raw);
      } catch {
        return { valid: false, message: "Invalid JSON. Please paste valid JSON data." };
      }

      if (!Array.isArray(data) || data.length === 0) {
        return { valid: false, message: "JSON must be a non-empty array of questions." };
      }

      for (let i = 0; i < data.length; i += 1) {
        const item = data[i];
        if (typeof item !== "object" || item === null) {
          return { valid: false, message: `Question ${i + 1}: each entry must be an object.` };
        }

        if (typeof item.question !== "string" || item.question.trim() === "") {
          return { valid: false, message: `Question ${i + 1}: \"question\" must be a non-empty string.` };
        }

        if (!Array.isArray(item.options) || item.options.length !== 4) {
          return { valid: false, message: `Question ${i + 1}: \"options\" must contain exactly 4 items.` };
        }

        if (!item.options.every((opt) => typeof opt === "string" && opt.trim() !== "")) {
          return { valid: false, message: `Question ${i + 1}: all options must be non-empty strings.` };
        }

        if (typeof item.correctAnswer !== "string" || !item.options.includes(item.correctAnswer)) {
          return { valid: false, message: `Question ${i + 1}: \"correctAnswer\" must match one option exactly.` };
        }

        if (Object.hasOwn(item, "explanation") && typeof item.explanation !== "string") {
          return { valid: false, message: `Question ${i + 1}: \"explanation\" must be a string when provided.` };
        }
      }

      return { valid: true, questions: data };
    }

    function getQuestionState(index) {
      const isAnswered = userAnswers[index] !== null;
      const isReview = reviewFlags[index] === true;

      if (isReview && isAnswered) {
        return "review-attempted";
      }
      if (isReview && !isAnswered) {
        return "review-unattempted";
      }
      if (isAnswered) {
        return "attempted";
      }
      return "unattempted";
    }

    function updateStats() {
      let attempted = 0;
      let unattempted = 0;
      let review = 0;

      for (let i = 0; i < questions.length; i += 1) {
        const state = getQuestionState(i);
        if (state === "attempted" || state === "review-attempted") {
          attempted += 1;
        }
        if (state === "unattempted" || state === "review-unattempted") {
          unattempted += 1;
        }
        if (state === "review-attempted" || state === "review-unattempted") {
          review += 1;
        }
      }

      attemptedCounter.textContent = `Attempted: ${attempted}`;
      unattemptedCounter.textContent = `Unattempted: ${unattempted}`;
      reviewCounter.textContent = `Marked for Review: ${review}`;

      attemptedSummary.textContent = `Attempted: ${attempted}`;
      unattemptedSummary.textContent = `Unattempted: ${unattempted}`;
      reviewSummary.textContent = `Marked for Review: ${review}`;
    }

    function renderPalette() {
      questionPalette.innerHTML = "";

      for (let i = 0; i < questions.length; i += 1) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `qnav-btn ${getQuestionState(i)}${i === currentIndex ? " current" : ""}`;
        btn.textContent = `${i + 1}`;
        btn.addEventListener("click", () => {
          currentIndex = i;
          renderQuestion();
        });
        questionPalette.appendChild(btn);
      }
    }

    function renderQuestion() {
      const q = questions[currentIndex];
      questionCounter.textContent = `Question ${currentIndex + 1} / ${questions.length}`;
      progressFill.style.width = `${((currentIndex + 1) / questions.length) * 100}%`;

      questionText.textContent = q.question;
      optionsList.innerHTML = "";

      q.options.forEach((optionText, optionIndex) => {
        const optionLabel = document.createElement("label");
        optionLabel.className = "option";

        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "answer";
        radio.value = optionText;
        radio.checked = userAnswers[currentIndex] === optionText;
        radio.disabled = testSubmitted;

        radio.addEventListener("change", () => {
          userAnswers[currentIndex] = optionText;
          updateStats();
          renderPalette();
        });

        const text = document.createElement("span");
        text.textContent = `${String.fromCharCode(65 + optionIndex)}. ${optionText}`;

        optionLabel.appendChild(radio);
        optionLabel.appendChild(text);
        optionsList.appendChild(optionLabel);
      });

      markReviewBtn.textContent = reviewFlags[currentIndex] ? "Unmark Review" : "Mark for Review";
      markReviewBtn.disabled = testSubmitted;

      prevBtn.disabled = currentIndex === 0;
      nextBtn.disabled = currentIndex === questions.length - 1;

      updateStats();
      renderPalette();
    }

    function calculateScore() {
      let score = 0;
      for (let i = 0; i < questions.length; i += 1) {
        if (userAnswers[i] === questions[i].correctAnswer) {
          score += 1;
        }
      }
      return score;
    }

    function showResultScreen() {
      const score = calculateScore();
      const total = questions.length;
      const pct = ((score / total) * 100).toFixed(2);

      scoreLine.textContent = `Score: ${score} / ${total}`;
      percentageLine.textContent = `Percentage: ${pct}%`;

      renderAllResults();

      quizScreen.style.display = "none";
      resultScreen.style.display = "block";
    }

    function buildPromptText(count, topic, difficulty) {
      return `No of questions: ${count}
Topic: ${topic}
Difficulty level: ${difficulty}

Task:
Generate EXACTLY the number of multiple-choice questions specified above on the given topic.

CRITICAL CONSTRAINTS (must be followed strictly):
1. Generate EXACTLY ${count} questions — not more, not less.
2. Each question must have exactly 4 options.
3. Only ONE option must be correct.
4. Questions must test understanding, not rote memorization.
5. Explanations must be short, clear, and concept-focused.
6. Difficulty must strictly follow the chosen level.

SELF-CHECK REQUIREMENT:
Before returning the final answer:
- Count the number of question objects.
- If the count is not EXACTLY ${count}, regenerate and fix it.
- Only return the output once the count is correct.

Output format:
Return the entire response inside ONE code block using triple backticks.
Do NOT include any text outside the code block.
Inside the code block, return ONLY valid JSON in the following structure.

IMPORTANT:
- The JSON array length MUST be EXACTLY ${count}.
- Each object must follow this schema exactly.

[
  {
    "question": "Question text",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": "Correct option text (must exactly match one option)",
    "explanation": "Brief explanation of why this option is correct"
  }
]`;
    }

    function renderAllResults() {
      questionResultList.innerHTML = "";

      for (let i = 0; i < questions.length; i += 1) {
        const question = questions[i];
        const correct = question.correctAnswer;
        const selected = userAnswers[i];

        let statusText = "Correct";
        let statusClass = "status-correct";

        if (selected === null) {
          statusText = "Unattempted";
          statusClass = "status-unattempted";
        } else if (selected !== correct) {
          statusText = "Wrong";
          statusClass = "status-wrong";
        }

        const item = document.createElement("div");
        item.className = "wrong-item";

        if (selected === correct) {
          item.classList.add("result-item-correct");
        } else {
          item.classList.add("result-item-wrong");
        }

        const status = document.createElement("span");
        status.className = `status-badge ${statusClass}`;
        status.textContent = statusText;

        const q = document.createElement("p");
        q.innerHTML = `<strong>Q${i + 1}:</strong> ${question.question}`;

        const your = document.createElement("p");
        your.innerHTML = `<span class="user-answer">Your answer:</span> ${selected ?? "Not Answered"}`;

        const right = document.createElement("p");
        right.innerHTML = `<span class="right-answer">Correct answer:</span> ${correct}`;

        item.appendChild(status);
        item.appendChild(q);
        item.appendChild(your);
        item.appendChild(right);

        if (typeof question.explanation === "string" && question.explanation.trim() !== "") {
          const explanation = document.createElement("p");
          explanation.className = "explanation";
          explanation.innerHTML = `<strong>Explanation:</strong> ${question.explanation}`;
          item.appendChild(explanation);
        }

        questionResultList.appendChild(item);
      }
    }

    function setStatus(message, type) {
      statusMsg.textContent = message;
      statusMsg.className = "status";
      if (type) {
        statusMsg.classList.add(type);
      }
    }

