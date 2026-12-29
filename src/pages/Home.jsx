import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Play, Plus } from "lucide-react";
import AdBannerCarousel from "../components/common/AdBannerCarousel";
import Brand from "../components/common/Brand";
import RouteLine from "../components/commute/RouteLine";
import SongRow from "../components/music/SongRow";
import { useOnBeat } from "../context/OnBeatContext";
import { useGlobalChart, useNearbyChart } from "../hooks/useCharts";
import { useCurrentPosition } from "../hooks/useCurrentPosition";
import { useLoadPlaylistSongs, usePlaylists } from "../hooks/usePlaylists";
import { useMainCommuteProfile } from "../hooks/useCommute";
import { saveLocation } from "../api/playback";
import { durationLabel } from "../utils/time";

const HOME_TOP_COUNT = 3; // 홈 미리보기에 보여줄 곡 수
const CHARTS = [
  ["global", "전체"],
  ["nearby", "내 주변"],
];

// songs: 곡 객체 배열 / errorMessage: 보여줄 에러 문장 (없으면 "")
function TopList({ songs, isLoading = false, errorMessage = "" }) {
  if (isLoading) return <div className="empty-state">불러오는 중...</div>;
  if (errorMessage) return <div className="empty-state">{errorMessage}</div>;
  if (!songs.length) {
    return <div className="empty-state">아직 집계된 차트가 없어요.</div>;
  }
  return songs.map((song, index) => (
    <SongRow
      key={song.id}
      song={song}
      rank={song.rank ?? index + 1}
      action="none"
    />
  ));
}

export default function Home() {
  const nav = useNavigate();
  const { playCollection, setToast } = useOnBeat();
  const [chart, setChart] = useState("global");

  // 오늘의 출근길: 가장 최근에 만든 통근 플레이리스트 + 대표 통근 프로필
  const { data: playlists = [] } = usePlaylists();
  const commutePlaylist = playlists
    .filter((p) => p.isCommute)
    .reduce((latest, p) => (!latest || p.id > latest.id ? p : latest), null);
  const { profile } = useMainCommuteProfile();
  const loadPlaylistSongs = useLoadPlaylistSongs();
  const playCommute = async () => {
    if (!commutePlaylist) {
      nav("/playlist/commute/create");
      return;
    }
    try {
      playCollection(await loadPlaylistSongs(commutePlaylist.id));
    } catch {
      setToast("플레이리스트를 불러오지 못했어요.");
    }
  };

  // 전체 인기곡: API (차트 화면과 같은 훅이라 캐시도 공유)
  const globalChart = useGlobalChart();

  // 주변 인기곡: 홈에 들어오면 바로 위치를 받아서 API 요청
  const { position, error: positionError } = useCurrentPosition(true);
  const nearbyChart = useNearbyChart(position);
  const nearbyLoading = nearbyChart.isLoading || (!position && !positionError); // 위치를 기다리는 동안도 로딩
  const nearbyError =
    positionError ?? (nearbyChart.isError ? "차트를 불러오지 못했어요." : "");

  // 위치를 받으면 서버에 최신 위치로 저장 (주변 랭킹·청취 인원 계산용)
  useEffect(() => {
    if (position) saveLocation(position).catch(() => {});
  }, [position]);

  const isGlobal = chart === "global";
  const topSongs = (
    (isGlobal ? globalChart.data : nearbyChart.data) ?? []
  ).slice(0, HOME_TOP_COUNT);

  return (
    <div>
      <section className="home-hero">
        <header>
          <Brand />
          <button
            className="icon-button"
            onClick={() => nav("/search")}
            aria-label="검색"
          >
            <Search size={24} />
          </button>
        </header>
        <div>
          <h1>오늘의 출근길</h1>
          <p>
            {profile
              ? `${profile.transport} · 예상 ${profile.averageMinutes ?? "-"}분`
              : "통근 경로를 등록해 주세요"}
          </p>
        </div>
        <RouteLine
          departure={profile?.departure?.placeName}
          arrival={profile?.arrival?.placeName}
        />
        <div className="home-hero-playlist">
          <div className="row-text">
            <strong>{commutePlaylist?.name ?? "출근 맞춤 플레이리스트"}</strong>
            <span>
              {commutePlaylist
                ? `${commutePlaylist.trackCount}곡 · ${durationLabel(commutePlaylist.totalDurationSec)}`
                : "아직 만들지 않았어요"}
            </span>
          </div>
          <button className="pill-button" onClick={playCommute}>
            {commutePlaylist ? (
              <>
                <Play size={17} fill="currentColor" /> 재생
              </>
            ) : (
              <>
                <Plus size={19} /> 만들기
              </>
            )}
          </button>
        </div>
      </section>
      <section className="section home-chart">
        <div className="section-head">
          <h2>지금 인기곡</h2>
          <div className="segments" role="group" aria-label="인기곡 범위">
            {CHARTS.map(([key, label]) => (
              <button
                key={key}
                className={chart === key ? "active" : ""}
                aria-pressed={chart === key}
                onClick={() => setChart(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <TopList
          songs={topSongs}
          isLoading={isGlobal ? globalChart.isLoading : nearbyLoading}
          errorMessage={
            isGlobal
              ? globalChart.isError
                ? "차트를 불러오지 못했어요."
                : ""
              : nearbyError
          }
        />
        <button
          className="text-button"
          onClick={() =>
            nav(isGlobal ? "/charts/top100" : "/charts/nearby50")
          }
        >
          {isGlobal ? "TOP 100 전체 보기" : "내 주변 TOP 50 보기"}
        </button>
      </section>
      {/* 광고 배너: 앱 프로모션 + 서버가 고른 맞춤 광고(있으면 맨 앞) */}
      <AdBannerCarousel />
    </div>
  );
}
