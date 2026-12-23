import { createPortal } from 'react-dom'
import type { CSSProperties } from 'react'
import Modal from './Modal'
import type { RoomProject } from './roomScene'
import { useTrackingText } from './tracking/ui'

const colors = ['#ff7775', '#f8c84b', '#69b5ff', '#78d6a1', '#b99aff']

export default function ProjectCelebration({
  project,
  onClose,
  onArchive,
  resolveAssignee,
}: {
  project: RoomProject
  onClose: () => void
  onArchive: () => void
  resolveAssignee?: (process: RoomProject['processes'][number]) => string
}) {
  const { l } = useTrackingText()
  return (
    <>
      {createPortal(
        <div className="celebration-effects" aria-hidden="true">
          {Array.from({ length: 5 }, (_, burst) => (
            <svg
              key={burst}
              className="firework"
              viewBox="0 0 160 160"
              style={
                {
                  '--burst-x': [15, 78, 38, 88, 9][burst] + '%',
                  '--burst-y': [25, 18, 12, 52, 65][burst] + '%',
                  '--burst-delay': burst * 0.45 + 's',
                } as CSSProperties
              }
            >
              <g className="firework-rays">
                {Array.from({ length: 24 }, (_, ray) => (
                  <line
                    key={ray}
                    x1="80"
                    y1="62"
                    x2="80"
                    y2={ray % 2 ? 14 : 5}
                    transform={`rotate(${ray * 15} 80 80)`}
                    stroke={colors[(ray + burst) % colors.length]}
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                ))}
              </g>
            </svg>
          ))}
          {Array.from({ length: 60 }, (_, i) => (
            <i
              key={i}
              className="celebration-confetti"
              style={
                {
                  '--confetti-x': ((i * 37) % 100) + '%',
                  '--confetti-delay': ((i * 13) % 22) / 10 + 's',
                  '--confetti-color': colors[i % colors.length],
                } as CSSProperties
              }
            />
          ))}
        </div>,
        document.body,
      )}
      <Modal title={l('โปรเจกต์สำเร็จ', 'Project complete')} onClose={onClose}>
        <div className="celebration-content">
          <div className="celebration-trophy" aria-hidden="true">
            🏆
          </div>
          <h2>{project.name}</h2>
          <p>
            {l(
              'ขอบคุณทุกคนที่ร่วมกันทำให้โปรเจกต์นี้สำเร็จ',
              'Thank you to everyone who helped complete this project.',
            )}
          </p>
          <ul>
            {project.processes.map((process) => (
              <li key={process.id}>
                <strong>
                  {resolveAssignee
                    ? resolveAssignee(process)
                    : process.assigneeName}
                </strong>
                <span>{process.name}</span>
              </li>
            ))}
          </ul>
          <div className="form-actions">
            <button className="primary-action" onClick={onArchive}>
              {l('ปิดโปรเจกต์', 'Close project')}
            </button>
          </div>
        </div>
      </Modal>
    </>
  )
}
