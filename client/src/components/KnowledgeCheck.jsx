import { useState } from "react";

export default function KnowledgeCheck({ topic }) {
  const questions = topic?.questions || [];
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  if (questions.length === 0) return null;

  const current = questions[index];
  const answered = selected !== null;
  const isCorrect = selected === current.correctIndex;

  function handleSelect(optionIndex) {
    if (answered) return;
    setSelected(optionIndex);
    if (optionIndex === current.correctIndex) {
      setScore((prev) => prev + 1);
    }
  }

  function handleNext() {
    if (index + 1 >= questions.length) {
      setFinished(true);
      return;
    }
    setIndex((prev) => prev + 1);
    setSelected(null);
  }

  function handleRestart() {
    setIndex(0);
    setSelected(null);
    setScore(0);
    setFinished(false);
  }

  if (finished) {
    return (
      <div className="quiz-card" role="status" aria-label="Knowledge check complete">
        <div className="quiz-head">
          <span className="quiz-eyebrow">KNOWLEDGE CHECK COMPLETE</span>
          <span className="quiz-score">
            {score}/{questions.length} correct
          </span>
        </div>
        <p className="quiz-summary">
          {score === questions.length
            ? `Great work! You got every ${topic.shortTitle.toLowerCase()} safety question right.`
            : `You answered ${score} of ${questions.length} correctly. Review the steps above or try again.`}
        </p>
        <button type="button" className="quiz-next-btn" onClick={handleRestart}>
          Retake Quiz
        </button>
      </div>
    );
  }

  return (
    <div className="quiz-card" role="region" aria-label={`${topic.shortTitle} knowledge check`}>
      <div className="quiz-head">
        <span className="quiz-eyebrow">
          QUICK CHECK · QUESTION {index + 1} OF {questions.length}
        </span>
        <span className="quiz-score">Score: {score}</span>
      </div>

      <p className="quiz-prompt">{current.prompt}</p>

      <div className="quiz-options">
        {current.options.map((option, optIdx) => {
          const isPicked = selected === optIdx;
          const isRightOption = optIdx === current.correctIndex;
          let stateClass = "";
          if (answered) {
            if (isRightOption) stateClass = " is-correct";
            else if (isPicked) stateClass = " is-wrong";
          }
          return (
            <button
              key={optIdx}
              type="button"
              className={`quiz-option${stateClass}`}
              disabled={answered}
              onClick={() => handleSelect(optIdx)}
            >
              {option}
            </button>
          );
        })}
      </div>

      {answered && (
        <div
          className={`quiz-feedback ${isCorrect ? "is-correct" : "is-wrong"}`}
          role="status"
        >
          <strong>{isCorrect ? "Correct!" : "Not quite."}</strong>{" "}
          <span>{current.explanation}</span>
          <div className="quiz-feedback-actions">
            <button type="button" className="quiz-next-btn" onClick={handleNext}>
              {index + 1 >= questions.length ? "See Results" : "Next Question"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
