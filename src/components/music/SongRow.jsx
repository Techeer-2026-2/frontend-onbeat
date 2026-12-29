import { Play, Plus, Check, X, Heart, MoreVertical } from "lucide-react";
import { secondsToTime } from "../../utils/time";
import { useOnBeat } from "../../context/OnBeatContext";
import Button from "../common/Button";

// 곡 한 줄
// action: menu(옵션) / favorite(좋아요) / add(담기) / remove(빼기) / none(재생만)
export default function SongRow({
  song,
  rank,
  showDuration = false,
  action = "menu",
  onAdd,
  onRemove,
  selected = false,
  onSongClick,
}) {
  const { playSong, toggleFavorite, isFavorite, setToast, setModal } =
    useOnBeat();
  const liked = isFavorite(song.id);
  const showMenu = () =>
    setModal({
      title: "곡 정보",
      content: (
        <div className="song-dialog">
          <img src={song.cover} alt="" />
          <h3>{song.title}</h3>
          <p>{song.artist}</p>
          {song.album && <p>{song.album}</p>}
          <p>재생 시간 {secondsToTime(song.duration)}</p>
          <Button
            onClick={() => {
              toggleFavorite(song);
              setModal(null);
              setToast("저장한 음악이 변경되었습니다.");
            }}
          >
            <Heart size={18} /> {liked ? "좋아요 해제" : "좋아요"}
          </Button>
        </div>
      ),
    });
  return (
    <div className="list-row song-row">
      {rank !== undefined && <b className="song-rank">{rank}</b>}
      <img className="cover" src={song.cover} alt="" />
      <div
        className={`row-text ${onSongClick ? "is-clickable" : ""}`}
        onClick={onSongClick}
      >
        <strong>{song.title}</strong>
        <span>
          {song.artist}
          {(showDuration || action === "menu") &&
            song.duration &&
            ` · ${secondsToTime(song.duration)}`}
        </span>
      </div>
      {action === "favorite" && (
        <button
          className={`icon-button ${liked ? "liked" : ""}`}
          onClick={() => toggleFavorite(song)}
          aria-label={liked ? "좋아요 해제" : "좋아요"}
        >
          <Heart size={20} fill={liked ? "currentColor" : "none"} />
        </button>
      )}
      <button
        className="icon-button play-button"
        onClick={() => playSong(song)}
        aria-label={`${song.title} 재생`}
      >
        <Play size={18} fill="currentColor" />
      </button>
      {action === "menu" && (
        <button
          className="icon-button more-button"
          onClick={showMenu}
          aria-label="옵션"
        >
          <MoreVertical size={20} />
        </button>
      )}
      {action === "add" && (
        <button
          className={`icon-button add-button ${selected ? "added" : ""}`}
          onClick={() => onAdd(song.id)}
          aria-label={selected ? "음악 선택됨" : "음악 추가"}
        >
          {selected ? <Check size={20} /> : <Plus size={20} />}
        </button>
      )}
      {action === "remove" && (
        <button
          className="icon-button more-button"
          onClick={() => onRemove(song.id)}
          aria-label="음악 제거"
        >
          <X size={20} />
        </button>
      )}
    </div>
  );
}
