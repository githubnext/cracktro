(() => {
  const Q = window.CracktroQuiz;
  Q.slide({
    id: "quiz-slowdown",
    question: "With the default final-seconds slowdown, how long does a 20 second question really run?",
    answers: ["20 s", "25 s", "30 s", "40 s"],
    correct: 1,
    seconds: 15,
    slow: { seconds: 5, factor: 2 },
    timer: "ring",
  });
})();
