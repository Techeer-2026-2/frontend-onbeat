import { TrainFront } from "lucide-react";

// 노선도 모양의 출발 → 도착 표시
// progress: 0~100 을 주면 지나온 구간을 칠하고 현재 위치를 보여준다 (없으면 노선만)
export default function RouteLine({
  departure,
  arrival,
  departureNote = "출발",
  arrivalNote = "도착",
  progress = null,
}) {
  const moving = progress !== null;
  return (
    <div className={`route-line ${moving ? "is-moving" : ""}`}>
      <div
        className="route-track"
        style={{ "--progress": (progress ?? 0) / 100 }}
        {...(moving && {
          role: "progressbar",
          "aria-label": "통근 진행률",
          "aria-valuenow": progress,
          "aria-valuemin": 0,
          "aria-valuemax": 100,
        })}
      >
        {moving && <i className="route-passed" />}
        <i className="route-stop" />
        <i className="route-stop end" />
        {moving && (
          <span className="route-now">
            <TrainFront size={18} aria-hidden="true" />
          </span>
        )}
      </div>
      <div className="route-names">
        <div>
          <strong>{departure || "출발지"}</strong>
          <span>{departureNote}</span>
        </div>
        <div>
          <strong>{arrival || "도착지"}</strong>
          <span>{arrivalNote}</span>
        </div>
      </div>
    </div>
  );
}
