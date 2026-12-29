import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Play } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import Tabs from "../components/common/Tabs";
import SongRow from "../components/music/SongRow";
import { useOnBeat } from "../context/OnBeatContext";
import { useGlobalChart, useNearbyChart } from "../hooks/useCharts";
import { useCurrentPosition } from "../hooks/useCurrentPosition";

export default function Charts() {
  const nav = useNavigate();
  const { pathname } = useLocation();
  const { playSong, playCollection } = useOnBeat();
  const [chart, setChart] = useState(
    pathname.includes("nearby") ? "nearby" : "global",
  );

  const globalChart = useGlobalChart();
  const { position, error: positionError } = useCurrentPosition(
    chart === "nearby",
  );
  const nearbyChart = useNearbyChart(position);

  const current = chart === "global" ? globalChart : nearbyChart;
  const songs = current.data ?? [];
  const isLoading =
    current.isLoading || (chart === "nearby" && !position && !positionError);
  const errorMessage =
    chart === "nearby" && positionError
      ? positionError
      : current.isError
        ? "차트를 불러오지 못했어요."
        : "";

  return (
    <div className="page">
      <PageHeader title="인기 차트" onBack={() => nav(-1)} />
      <Tabs
        options={[
          ["global", "전체 TOP 100"],
          ["nearby", "내 주변 TOP 50"],
        ]}
        value={chart}
        onChange={setChart}
        label="차트 종류"
      />
      <div className="list-toolbar">
        <span>총 {songs.length}곡</span>
        <button
          className="text-button"
          onClick={() => playCollection(songs)}
          disabled={!songs.length}
        >
          <Play size={15} fill="currentColor" /> 전체 재생
        </button>
      </div>
      <div>
        {isLoading && <div className="empty-state">차트를 불러오는 중...</div>}
        {errorMessage && <div className="empty-state">{errorMessage}</div>}
        {!isLoading && !errorMessage && !songs.length && (
          <div className="empty-state">아직 집계된 차트가 없어요.</div>
        )}
        {songs.map((song, index) => (
          <SongRow
            key={song.id}
            song={song}
            rank={song.rank ?? index + 1} // 서버가 준 순위가 있으면 사용
            showDuration
            action="favorite"
            onSongClick={() => playSong(song)}
          />
        ))}
      </div>
    </div>
  );
}
