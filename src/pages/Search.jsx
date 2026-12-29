import { useState } from "react";
import { Search as SearchIcon, X } from "lucide-react";
import PlaylistRow from "../components/music/PlaylistRow"; // 플레이리스트 한 줄
import Section from "../components/common/Section"; // 제목이 있는 구역
import Select from "../components/common/Select"; // 드롭다운 선택 상자
import SongRow from "../components/music/SongRow"; // 곡 한 줄
import Tabs from "../components/common/Tabs";
import { useOnBeat } from "../context/OnBeatContext"; // 앱 전체가 공유하는 상태
import { useSearchMusic } from "../hooks/useSearchMusic"; // 검색어를 받아 해당하는 음악 데이터 목록을 가져오는 훅
import { usePlaylists } from "../hooks/usePlaylists"; // 내 플레이리스트 (서버)

const ALL = "전체";
const types = [ALL, "곡", "아티스트", "플레이리스트"].map((t) => [t, t]);
const PREVIEW_COUNT = 5; // "전체" 탭에서 미리 보여줄 곡 수

// Todo: 추천 검색어는 서버에서 받아오기
const recommended = [
  "혼자 듣기 좋은 노래",
  "감성 발라드",
  "출근길 플레이리스트",
  "여름 노래",
];

// 컴포넌트
export default function Search() {
  const { recent, setRecent, addRecent } = useOnBeat();
  const { data: playlists = [] } = usePlaylists();
  const [query, setQuery] = useState(""),
    [type, setType] = useState(ALL),
    [sort, setSort] = useState("정확도순");
  const search = useSearchMusic(query.trim());
  const apiSongs = search.data ?? [];
  const isLoading = search.isLoading;
  const error = search.isError ? "검색 결과를 불러오지 못했어요." : "";
  const q = query.trim().toLowerCase();
  const matchingSongs =
    sort === "제목순"
      ? [...apiSongs].sort((a, b) => a.title.localeCompare(b.title))
      : apiSongs;
  const matchingPlaylists = playlists.filter(
    (p) => `${p.name} ${p.description}`.toLowerCase().includes(q),
  );
  // 검색 결과 곡들의 가수 목록 (중복 제거)
  const artists = [...new Set(apiSongs.map((s) => s.artist))];
  const submit = (e) => {
    e?.preventDefault();
    addRecent(query);
  };
  const pick = (word) => {
    setQuery(word);
    addRecent(word);
  };
  const shows = (name) => type === ALL || type === name;
  const visibleSongs =
    type === ALL ? matchingSongs.slice(0, PREVIEW_COUNT) : matchingSongs;

  return (
    <div className="page">
      <h1 className="sr-only">검색</h1>
      <form className="input-box search-box" onSubmit={submit}>
        <SearchIcon size={21} aria-hidden="true" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="노래, 아티스트, 플레이리스트"
          aria-label="음악 검색"
          enterKeyHint="search"
        />
        {query && (
          <button
            type="button"
            className="icon-button"
            onClick={() => setQuery("")}
            aria-label="검색어 지우기"
          >
            <X size={19} />
          </button>
        )}
      </form>
      {!q ? (
        <>
          <Section
            title="최근 검색어"
            action={
              recent.length > 0 && (
                <button className="text-button" onClick={() => setRecent([])}>
                  전체 삭제
                </button>
              )
            }
          >
            {recent.length ? (
              <div className="chips">
                {recent.map((word) => (
                  <button key={word} onClick={() => pick(word)}>
                    {word}
                  </button>
                ))}
              </div>
            ) : (
              <p className="form-note">최근 검색어가 없습니다.</p>
            )}
          </Section>
          <Section title="추천 검색어">
            <div className="chips">
              {recommended.map((word) => (
                <button key={word} onClick={() => pick(word)}>
                  {word}
                </button>
              ))}
            </div>
          </Section>
        </>
      ) : (
        <>
          <Tabs
            options={types}
            value={type}
            onChange={setType}
            label="검색 결과 종류"
          />
          {shows("곡") && (
            <Section
              title="곡"
              action={
                <Select
                  className="select--compact"
                  value={sort}
                  options={["정확도순", "제목순"]}
                  onValueChange={setSort}
                  ariaLabel="검색 결과 정렬"
                />
              }
            >
              {isLoading && <div className="empty-state">검색 중...</div>}
              {error && <div className="empty-state">{error}</div>}
              {!isLoading && !error && !matchingSongs.length && (
                <div className="empty-state">검색 결과가 없습니다.</div>
              )}
              {!isLoading &&
                !error &&
                visibleSongs.map((song) => <SongRow song={song} key={song.id} />)}
              {matchingSongs.length > visibleSongs.length && (
                <button className="text-button" onClick={() => setType("곡")}>
                  곡 {matchingSongs.length}개 모두 보기
                </button>
              )}
            </Section>
          )}
          {shows("아티스트") && (
            <Section title="아티스트">
              {artists.length ? (
                <div className={`artists ${type === ALL ? "is-row" : ""}`}>
                  {artists.map((artist) => (
                    <button key={artist} onClick={() => pick(artist)}>
                      <span aria-hidden="true">{artist[0]}</span>
                      <b>{artist}</b>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="empty-state">일치하는 아티스트가 없습니다.</div>
              )}
            </Section>
          )}
          {shows("플레이리스트") && (
            <Section title="내 플레이리스트">
              {matchingPlaylists.map((p) => (
                <PlaylistRow key={p.id} playlist={p} />
              ))}
              {!matchingPlaylists.length && (
                <div className="empty-state">
                  일치하는 플레이리스트가 없습니다.
                </div>
              )}
            </Section>
          )}
        </>
      )}
    </div>
  );
}
