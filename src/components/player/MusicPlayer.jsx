import { SkipBack, SkipForward, Play, Pause, Heart, Music2 } from "lucide-react";
import { useOnBeat } from "../../context/OnBeatContext";
import { secondsToTime } from "../../utils/time";

// 하단 내비게이션 위에 항상 떠 있는 플레이어 바
// 고른 곡이 없으면 안내 문구와 함께 버튼을 비활성화해서 보여준다
export default function MusicPlayer() {
  const {
    currentSong,
    isPlaying,
    togglePlay,
    skip,
    position,
    duration,
    seek,
    isFavorite,
    toggleFavorite,
  } = useOnBeat();
  const empty = !currentSong;
  const liked = !empty && isFavorite(currentSong.id);
  const timeText = `${secondsToTime(empty ? 0 : position)} / ${secondsToTime(empty ? 0 : duration)}`;
  return (
    <div className={`music-player ${empty ? "is-empty" : ""}`}>
      <input
        className="player-seek"
        type="range"
        min="0"
        max={duration || 1}
        value={Math.min(position, duration || 0)}
        onChange={(e) => seek(+e.target.value)}
        style={{ "--value": `${duration ? (position / duration) * 100 : 0}%` }}
        aria-label="곡 탐색"
        aria-valuetext={timeText}
        title={timeText}
        disabled={empty}
      />
      {empty ? (
        <span className="player-cover player-cover-empty">
          <Music2 size={20} aria-hidden="true" />
        </span>
      ) : (
        <img className="player-cover" src={currentSong.cover} alt="" />
      )}
      <div className="row-text">
        <strong>{empty ? "재생 중인 곡이 없어요" : currentSong.title}</strong>
        <span>{empty ? "듣고 싶은 곡을 골라 보세요" : currentSong.artist}</span>
      </div>
      <div className="player-controls">
        <button
          className={`icon-button ${liked ? "liked" : ""}`}
          onClick={() => toggleFavorite(currentSong)}
          aria-label={liked ? "좋아요 해제" : "좋아요"}
          disabled={empty}
        >
          <Heart size={21} fill={liked ? "currentColor" : "none"} />
        </button>
        <button
          className="icon-button"
          onClick={() => skip(-1)}
          aria-label="이전 곡"
          disabled={empty}
        >
          <SkipBack size={20} fill="currentColor" />
        </button>
        <button
          className="icon-button"
          onClick={togglePlay}
          aria-label={isPlaying ? "일시정지" : "재생"}
          disabled={empty}
        >
          {isPlaying ? (
            <Pause size={25} fill="currentColor" strokeWidth={1} />
          ) : (
            <Play size={25} fill="currentColor" strokeWidth={1} />
          )}
        </button>
        <button
          className="icon-button"
          onClick={() => skip(1)}
          aria-label="다음 곡"
          disabled={empty}
        >
          <SkipForward size={20} fill="currentColor" />
        </button>
      </div>
    </div>
  );
}
