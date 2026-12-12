// Three scored questions (default identities, a ring timer, custom identities), an unscored vote and the final
// leaderboard (engine/quiz.js). Answers wear the default identities Claude, Copilot, Codex and Pi in order.
(() => {
  const Q = window.CracktroQuiz;
  Q.slide({
    id: "quiz-infra",
    question: "What does the Cracktro live room need besides Node.js?",
    answers: ["A database", "Redis", "Nothing else", "Docker"],
    correct: 2,
    seconds: 20,
  });
  Q.slide({
    id: "quiz-slowdown",
    question: "With the default final-seconds slowdown, how long does a 20 second question really run?",
    answers: ["20 s", "25 s", "30 s", "40 s"],
    correct: 1,
    seconds: 15,
    slow: { seconds: 5, factor: 2 },
    timer: "ring",
  });
  Q.slide({
    id: "quiz-final",
    question: "True or false: you can change a quiz answer after you send it.",
    answers: [
      { text: "True", name: "Yes", color: "#3fb950", shape: "star" },
      { text: "False", name: "No", color: "#f85149", shape: "hexagon" },
    ],
    correct: 1,
    seconds: 10,
    slow: false,
    timer: "digits",
  });
  Q.vote({
    id: "quiz-vote",
    question: "Which agent will you try next?",
    answers: ["Claude Code", "GitHub Copilot", "Codex CLI", "Pi"],
  });
  Q.leaderboard({ id: "quiz-leaders", title: "Leaderboard" });
})();
