import EmergencyAlert from "./EmergencyAlert.jsx";
import FireExtinguisherUI from "./FireExtinguisherUI.jsx";
import GameSettingsModal from "./GameSettingsModal.jsx";
import GameStatusState from "./GameStatusState.jsx";
import InventoryUI from "./InventoryUI.jsx";
import LearningPanel from "./LearningPanel.jsx";
import MissionCompleteModal from "./MissionCompleteModal.jsx";
import MissionPanel from "./MissionPanel.jsx";
import MissionResultsModal from "./MissionResultsModal.jsx";
import MultiplayerStatusUI from "./MultiplayerStatusUI.jsx";
import PauseMenu from "./PauseMenu.jsx";
import PlayerStatusUI from "./PlayerStatusUI.jsx";
import SmokeUI from "./SmokeUI.jsx";
import { normalizeDisasterAlert } from "../game/disasterAdapter.js";
import "./Hud.css";

// DOM overlay layered above the 3D Canvas with pointer-events disabled on the
// container so camera/canvas interactions pass straight through empty space.
export default function Hud({
  disasterState,
  disasterAlert,
  phase,
  scene,
  extinguisherRef,
  playerRef,
  isCovered = false,
  hasNearbyFire = false,
  holdingExtinguisher = false,
  activeProp = null,
  health,
  maxHealth,
  injuries,
  missionPanel,
  completionModal,
  resultsModal,
  learningGuide,
  pauseMenu,
  settingsModal,
  showLearningTips = true,
  reduceMotion = false,
  multiplayerStatus = "idle",
  remotePlayers = {},
}) {
  return (
    <div
      className="hud-overlay"
      data-phase={phase}
      data-scene={scene}
      data-reduce-motion={reduceMotion ? "true" : "false"}
    >
      <div className="hud-slot hud-slot-top-left">
        {missionPanel && (
          <MissionPanel scene={scene} phase={phase} {...missionPanel} />
        )}
      </div>
      <div className="hud-slot hud-slot-top-right">
        <MultiplayerStatusUI
          status={multiplayerStatus}
          remotePlayers={remotePlayers}
        />
        <PlayerStatusUI
          phase={phase}
          scene={scene}
          disasterState={disasterState}
          isCovered={isCovered}
          hasNearbyFire={hasNearbyFire}
          holdingExtinguisher={holdingExtinguisher}
          health={health}
          maxHealth={maxHealth}
          injuries={injuries}
        />
        <SmokeUI playerRef={playerRef} scene={scene} />
      </div>

      <div className="hud-slot hud-slot-bottom-left">
        {phase === "playing" && showLearningTips && (
          <LearningPanel
            mode="tip"
            visible
            scene={scene}
            disasterState={disasterState}
            hasNearbyFire={hasNearbyFire}
            holdingExtinguisher={holdingExtinguisher}
            onOpenGuide={learningGuide?.onOpen}
          />
        )}
        <footer className="controls-card">
          <span className="controls-title">MOVEMENT</span>
          <div className="key-row">
            <kbd>W</kbd>
            <kbd>A</kbd>
            <kbd>S</kbd>
            <kbd>D</kbd>
          </div>
          <span className="controls-help">or arrow keys</span>
          {scene === "classroom" && (
            <div className="controls-actions">
              <span>
                <kbd>F</kbd> interact
              </span>
              <span>
                <kbd>C</kbd> cover
              </span>
            </div>
          )}
          <p>The camera follows your player</p>
        </footer>
      </div>

      <div className="hud-slot hud-slot-bottom-center">
        <FireExtinguisherUI extinguisherRef={extinguisherRef} />
        <InventoryUI activeProp={activeProp} scene={scene} />
      </div>

      <EmergencyAlert
        alert={disasterAlert ?? normalizeDisasterAlert(disasterState)}
      />

      {completionModal?.visible && (
        <MissionCompleteModal scene={scene} {...completionModal} />
      )}

      {resultsModal?.visible && (
        <MissionResultsModal {...resultsModal} />
      )}

      {learningGuide?.visible && (
        <LearningPanel
          key={learningGuide.topicId || "default"}
          mode="guide"
          visible
          initialTopicId={learningGuide.topicId}
          onClose={learningGuide.onClose}
        />
      )}

      {pauseMenu && <PauseMenu scene={scene} {...pauseMenu} />}

      {settingsModal && <GameSettingsModal {...settingsModal} />}

      <GameStatusState
        variant="overlay"
        phase={phase}
        missionState={missionPanel?.missionState}
      />
    </div>
  );
}
