import { useRef, useState } from "react";
import { Plus, Minus, LocateFixed, MapPinOff } from "lucide-react";
import Button from "../components/common/Button";
import RouteLine from "../components/commute/RouteLine";
import RouteManager from "../components/commute/RouteManager";
import KakaoMap from "../components/commute/KakaoMap";
import { useOnBeat } from "../context/OnBeatContext";
import {
  useActiveCommuteSession,
  useCancelCommute,
  useCompleteCommute,
  useMainCommuteProfile,
  useStartCommute,
} from "../hooks/useCommute";
import { usePlaylists } from "../hooks/usePlaylists";
import { useNow } from "../hooks/useNow";
import { durationLabel } from "../utils/time";

const timeLabel = (iso) =>
  iso
    ? new Date(iso).toLocaleTimeString("ko-KR", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "-";

// 진행 중인 통근의 진행률(%)과 남은 시간(분)
function commuteProgress(session, now) {
  const start = Date.parse(session.startedAt);
  const end = session.expectedArrivalAt
    ? Date.parse(session.expectedArrivalAt)
    : start + (session.expectedDurationMinutes ?? 0) * 60000;
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start)
    return { progress: 0, remaining: null };
  return {
    progress: Math.min(
      100,
      Math.max(0, Math.round(((now - start) / (end - start)) * 100)),
    ),
    remaining: Math.max(0, Math.ceil((end - now) / 60000)),
  };
}

export default function Map() {
  const { setModal, setToast } = useOnBeat();
  // 카카오맵 키가 없거나 SDK 로딩에 실패하면 안내 문구를 보여준다
  const [mapFailed, setMapFailed] = useState(
    !import.meta.env.VITE_KAKAO_MAP_KEY,
  );
  const mapRef = useRef(null);
  const now = useNow();
  const { profile, isLoading: profileLoading } = useMainCommuteProfile();
  const sessionQuery = useActiveCommuteSession();
  const session = sessionQuery.data ?? null;
  const { data: playlists = [] } = usePlaylists();
  const commutePlaylist = playlists
    .filter((p) => p.isCommute)
    .reduce((latest, p) => (!latest || p.id > latest.id ? p : latest), null);
  const startCommute = useStartCommute(),
    completeCommute = useCompleteCommute(),
    cancelCommute = useCancelCommute();
  const busy =
    startCommute.isPending ||
    completeCommute.isPending ||
    cancelCommute.isPending;
  const { progress, remaining } = session
    ? commuteProgress(session, now)
    : { progress: 0, remaining: null };
  const isLoading = profileLoading || sessionQuery.isLoading;

  // 지금 상황을 한 문장으로 (화면에서 가장 크게 보인다)
  const headline = () => {
    if (isLoading) return "불러오는 중...";
    if (sessionQuery.isError) return "통근 상태를 불러오지 못했어요";
    if (session) {
      if (remaining === null) return "통근 중이에요";
      return remaining > 0 ? `${remaining}분 남았어요` : "곧 도착해요";
    }
    return profile ? "아직 출발 전이에요" : "통근 경로를 등록해 주세요";
  };
  const summary = [
    session ? "통근 중" : "나의 통근",
    profile?.transport,
    !session &&
      profile?.averageMinutes != null &&
      `예상 ${profile.averageMinutes}분`,
  ]
    .filter(Boolean)
    .join(" · ");

  const openManager = () =>
    setModal({
      title: "내 통근 경로 관리",
      content: (
        <RouteManager profile={profile} onClose={() => setModal(null)} />
      ),
    });
  const start = () => {
    if (!profile) {
      openManager();
      return;
    }
    startCommute.mutate(
      { commuteProfileId: profile.id, playlistId: commutePlaylist?.id },
      {
        onSuccess: () =>
          setToast("통근을 시작했어요. 듣는 음악이 통근 기록에 남아요."),
        onError: (error) =>
          setToast(error?.message || "통근을 시작하지 못했어요."),
      },
    );
  };
  const complete = () =>
    completeCommute.mutate(session.id, {
      onSuccess: (summary) =>
        setToast(
          `통근 완료! ${summary?.playedTrackCount ?? 0}곡 · ${durationLabel(summary?.totalPlayedSeconds ?? 0)} 들었어요.`,
        ),
      onError: (error) => setToast(error?.message || "통근을 끝내지 못했어요."),
    });
  const cancel = () =>
    cancelCommute.mutate(session.id, {
      onSuccess: () => setToast("통근을 취소했어요."),
      onError: (error) =>
        setToast(error?.message || "통근을 취소하지 못했어요."),
    });

  return (
    <div className="map-page">
      <div className="map-canvas">
        {mapFailed ? (
          <div className="map-empty">
            <MapPinOff size={28} aria-hidden="true" />
            <p>지금은 지도를 표시할 수 없어요.</p>
          </div>
        ) : (
          <>
            <KakaoMap
              ref={mapRef}
              departure={profile?.departure}
              arrival={profile?.arrival}
              onError={() => setMapFailed(true)}
            />
            <div className="map-zoom">
              <button
                className="icon-button"
                onClick={() => mapRef.current?.zoomIn()}
                aria-label="지도 확대"
              >
                <Plus size={20} />
              </button>
              <button
                className="icon-button"
                onClick={() => mapRef.current?.zoomOut()}
                aria-label="지도 축소"
              >
                <Minus size={20} />
              </button>
              <button
                className="icon-button"
                onClick={() => mapRef.current?.reset()}
                aria-label="지도 초기화"
              >
                <LocateFixed size={20} />
              </button>
            </div>
          </>
        )}
      </div>
      <section className="commute-status">
        <div className="commute-headline">
          <div>
            <p>{summary}</p>
            <h1>{headline()}</h1>
          </div>
          {profile && (
            <button className="text-button" onClick={openManager}>
              경로 관리
            </button>
          )}
        </div>
        {profile && (
          <RouteLine
            departure={profile.departure?.placeName}
            arrival={profile.arrival?.placeName}
            departureNote={
              session ? `${timeLabel(session.startedAt)} 출발` : "출발"
            }
            arrivalNote={
              session
                ? `${timeLabel(session.expectedArrivalAt)} 도착 예정`
                : "도착"
            }
            progress={session ? progress : null}
          />
        )}
        {session ? (
          <div className="button-row">
            <Button onClick={complete} disabled={busy}>
              통근 완료
            </Button>
            <Button
              variant="secondary"
              className="btn-narrow"
              onClick={cancel}
              disabled={busy}
            >
              취소
            </Button>
          </div>
        ) : (
          <>
            <p className="form-note">
              통근을 시작하면 듣는 음악이 통근 기록에 남아요.
            </p>
            <Button onClick={start} disabled={busy || isLoading}>
              {profile || isLoading ? "통근 시작" : "경로 등록"}
            </Button>
          </>
        )}
      </section>
    </div>
  );
}
