import { useState } from "react";
import {
  LEARNING_TOPICS,
  getTopicById,
  getTopicForContext,
} from "../game/learningContent.js";
import KnowledgeCheck from "./KnowledgeCheck.jsx";
import "./LearningPanel.css";

// Reusable preparedness UI supporting two modes:
// - "tip": compact during-mission safety tip card inside Hud
// - "guide": full modal guide + KnowledgeCheck opened from menus or tip card
export default function LearningPanel({
  mode = "guide",
  visible = true,
  initialTopicId = null,
  scene = "classroom",
  disasterState = "none",
  hasNearbyFire = false,
  holdingExtinguisher = false,
  onOpenGuide,
  onClose,
}) {
  const [selectedTopicId, setSelectedTopicId] = useState(
    () => initialTopicId || LEARNING_TOPICS[0].id
  );
  const [tipMinimized, setTipMinimized] = useState(false);

  if (!visible) return null;

  if (mode === "tip") {
    const contextTopic = getTopicForContext({
      scene,
      disasterState,
      hasNearbyFire,
      holdingExtinguisher,
    });

    return (
      <aside className="learning-tip-card" aria-label="Safety tip">
        <div className="learning-tip-head">
          <span className="learning-tip-eyebrow">
            TIP · {contextTopic.shortTitle}
          </span>
          <div className="learning-tip-actions">
            {onOpenGuide && (
              <button
                type="button"
                className="learning-tip-btn"
                onClick={() => onOpenGuide(contextTopic.id)}
              >
                Guide &amp; Quiz
              </button>
            )}
            <button
              type="button"
              className="learning-tip-btn"
              aria-expanded={!tipMinimized}
              onClick={() => setTipMinimized((prev) => !prev)}
            >
              {tipMinimized ? "Show" : "Hide"}
            </button>
          </div>
        </div>
        {!tipMinimized && (
          <>
            <p className="learning-tip-text">{contextTopic.quickTip}</p>
            <small className="learning-tip-source">
              Source: {contextTopic.source}
            </small>
          </>
        )}
      </aside>
    );
  }

  const activeTopic = getTopicById(selectedTopicId);

  return (
    <div
      className="learning-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Disaster preparedness guide"
    >
      <div className="learning-modal">
        <div className="learning-modal-head">
          <div>
            <span className="learning-modal-eyebrow">PREPAREDNESS GUIDE</span>
            <h2>{activeTopic.title}</h2>
          </div>
          {onClose && (
            <button
              type="button"
              className="learning-close-btn"
              onClick={onClose}
            >
              Close
            </button>
          )}
        </div>

        <div className="learning-tabs" role="tablist" aria-label="Disaster topics">
          {LEARNING_TOPICS.map((topic) => (
            <button
              key={topic.id}
              type="button"
              role="tab"
              aria-selected={topic.id === activeTopic.id}
              className={`learning-tab${topic.id === activeTopic.id ? " is-active" : ""}`}
              onClick={() => setSelectedTopicId(topic.id)}
            >
              {topic.shortTitle}
            </button>
          ))}
        </div>

        <p className="learning-topic-summary">{activeTopic.summary}</p>

        <ol className="learning-steps">
          {activeTopic.steps.map((step, index) => (
            <li key={step.heading} className="learning-step">
              <strong>
                {index + 1}. {step.heading}
              </strong>
              <p>{step.detail}</p>
              <small>Source: {step.source}</small>
            </li>
          ))}
        </ol>

        <div className="learning-source-box">
          <strong>Topic reference:</strong> {activeTopic.source}
        </div>

        <KnowledgeCheck key={activeTopic.id} topic={activeTopic} />
      </div>
    </div>
  );
}
