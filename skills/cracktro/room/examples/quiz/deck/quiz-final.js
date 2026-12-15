(() => {
  const Q = window.CracktroQuiz;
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
})();
