import { useState } from "react";

interface Props {
  collapsed: boolean;
  onToggle: () => void;
}

export function InfoPanel({ collapsed, onToggle }: Props) {
  const [tab, setTab] = useState<"problem" | "solution" | "contributions">("problem");

  if (collapsed) {
    return (
      <button className="info-collapsed" onClick={onToggle} title="Show paper context">
        <span className="info-collapse-icon">📄</span>
      </button>
    );
  }

  return (
    <div className="info-panel">
      <div className="info-header">
        <div className="info-paper-badge">IEEE TITS · Vol.26 No.11 · Nov 2025</div>
        <button className="info-close" onClick={onToggle}>✕</button>
      </div>
      <div className="info-title">
        Edge Computing-Based Contributed Perception and Autonomous Vehicle Groups in Open Scenes
      </div>
      <div className="info-authors">
        Qichao Mao, Jiujun Cheng, MengChu Zhou, Zhangkai Ni, Shangce Gao, Chuanhuang Li
      </div>

      <div className="info-tabs">
        <button className={`itab ${tab === "problem" ? "active" : ""}`} onClick={() => setTab("problem")}>Problem</button>
        <button className={`itab ${tab === "solution" ? "active" : ""}`} onClick={() => setTab("solution")}>Solution</button>
        <button className={`itab ${tab === "contributions" ? "active" : ""}`} onClick={() => setTab("contributions")}>Contributions</button>
      </div>

      {tab === "problem" && (
        <div className="info-content">
          <InfoBullet color="#ef4444" icon="⚠" title="Blind Spots">
            Peripheral nodes cannot fully perceive surroundings due to inherent disturbances and occlusions. Existing methods ignore spatial complementarity of perception.
          </InfoBullet>
          <InfoBullet color="#f59e0b" icon="⚡" title="Lumped-load">
            Semi-centralized AVGs concentrate load on leaders. If a leader fails or disconnects, the entire group must reselect, wasting compute and network resources.
          </InfoBullet>
          <InfoBullet color="#3b82f6" icon="🚗" title="Open Scene Challenges">
            Complex road topologies with human vehicles, traffic lights, roadside obstacles, and pedestrians — highway-only methods do not apply.
          </InfoBullet>
        </div>
      )}

      {tab === "solution" && (
        <div className="info-content">
          <InfoBullet color="#22c55e" icon="1" title="Contributed Perception (CP)">
            Edge-computing based paradigm where vehicles pre-assess viability of CP relationships using a matrix quantification of perception capabilities before any data exchange.
          </InfoBullet>
          <InfoBullet color="#06b6d4" icon="2" title="TIFP — Transformer Prediction">
            Transformer-based Impact Factor Prediction network captures global temporal dependencies of interference factors: χᵢⱼ, δᵢⱼ, κᵢⱼ, ϕᵢⱼ, ξᵢⱼ, τᵢⱼ.
          </InfoBullet>
          <InfoBullet color="#a855f7" icon="3" title="Distributed AVG Formation">
            4-objective model (Contribution, Persistence, Accessibility, Timeliness) solved via Binary PSO under constraints — no central leader required.
          </InfoBullet>
        </div>
      )}

      {tab === "contributions" && (
        <div className="info-content">
          <div className="contrib-row">
            <span className="contrib-num">①</span>
            <span className="contrib-text">
              <strong>CP paradigm:</strong> Novel inter-vehicle interaction based on edge computing. Matrix quantification of perception capabilities enables pre-evaluation of CP effectiveness.
            </span>
          </div>
          <div className="contrib-row">
            <span className="contrib-num">②</span>
            <span className="contrib-text">
              <strong>Distributed AVG:</strong> TIFP predicts CP influencing factors. Multi-objective AVG model (C, P, Γ, T) solved by BPSO — first distributed AVG in open scenes supporting cooperative perception.
            </span>
          </div>
          <div className="contrib-row">
            <span className="contrib-num">③</span>
            <span className="contrib-text">
              <strong>Results:</strong> TIFP achieves lower MSE than VCP and NPIFP. CPF outperforms ECGF and AVGM on ACTS, APTS, AATS, ATTS in both Open-SH and PSD scenes.
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

function InfoBullet({
  color,
  icon,
  title,
  children,
}: {
  color: string;
  icon: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="info-bullet">
      <span className="ib-icon" style={{ background: color }}>{icon}</span>
      <div className="ib-body">
        <div className="ib-title" style={{ color }}>{title}</div>
        <div className="ib-text">{children}</div>
      </div>
    </div>
  );
}
