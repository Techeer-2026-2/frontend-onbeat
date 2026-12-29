import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {ArrowDownUp,Check,Play,Plus} from 'lucide-react';
import Button from '../components/common/Button';
import PageHeader from '../components/common/PageHeader';
import Section from '../components/common/Section';
import PlaceInput from '../components/commute/PlaceInput';
import Select from '../components/common/Select';
import {useOnBeat} from '../context/OnBeatContext';
import {useGenerateCommutePlaylist,useMainCommuteProfile,useRouteEstimate,useSaveCommuteProfile} from '../hooks/useCommute';
import {useRemovePlaylistTracks} from '../hooks/usePlaylists';
import {TRANSPORT_OPTIONS} from '../api/mappers';
import {secondsToTime,durationLabel,totalTime} from '../utils/time';

const AVERAGE_SONG_MINUTES=3.5; // 통근 시간으로 곡 수를 정할 때 쓰는 곡 평균 길이
const samePlace=(a,b)=>!!a&&!!b&&a.latitude===b.latitude&&a.longitude===b.longitude;

// 저장된 통근 프로필을 다 불러온 다음 폼을 그린다 (처음 값으로 프로필을 쓰기 위해)
export default function CreateCommutePlaylist(){
 const {profile,isLoading}=useMainCommuteProfile();
 if(isLoading)return <div className="page"><p className="empty-state">통근 정보를 불러오는 중...</p></div>;
 return <CommuteForm key={profile?.id??'new'} profile={profile}/>;
}

function CommuteForm({profile}){
 const nav=useNavigate();const {setToast,playCollection}=useOnBeat();
 const [origin,setOrigin]=useState(profile?.departure??null),[destination,setDestination]=useState(profile?.arrival??null),[transport,setTransport]=useState(profile?.transport??TRANSPORT_OPTIONS[0]);
 const [generated,setGenerated]=useState(null); // 서버가 만들어 준 통근 플레이리스트
 const [kept,setKept]=useState([]); // 남길 곡의 playlistTrackId
 const saveProfile=useSaveCommuteProfile(),generate=useGenerateCommutePlaylist(),removeTracks=useRemovePlaylistTracks();

 const route=useRouteEstimate({origin,destination,transport});
 const sameAsProfile=!!profile&&samePlace(profile.departure,origin)&&samePlace(profile.arrival,destination)&&profile.transport===transport;
 const minutes=route.data??(sameAsProfile?profile.averageMinutes:null);
 const songs=generated?.songs??[];
 const keptSongs=songs.filter(song=>kept.includes(song.playlistTrackId));
 const isBusy=saveProfile.isPending||generate.isPending||removeTracks.isPending;

 const recommend=async()=>{
  if(!origin||!destination){setToast('출발지와 도착지를 검색해서 목록에서 골라 주세요.');return}
  let step='profile';
  try{
   const saved=sameAsProfile?profile:await saveProfile.mutateAsync({profileId:profile?.id,origin,destination,transport});
   step='generate';
   const size=Math.min(50,Math.max(5,Math.round((minutes??30)/AVERAGE_SONG_MINUTES)));
   const playlist=await generate.mutateAsync({commuteProfileId:saved.id,name:`${origin.placeName} → ${destination.placeName} 통근 음악`,size,origin});
   setGenerated(playlist);setKept((playlist.songs??[]).map(song=>song.playlistTrackId));
  }catch(error){
   // 배포 환경(CloudFront)은 서버의 404 를 index.html 로 바꿔 버려서 서버 메시지가 사라진다.
   // 추천 생성의 404 는 "추천할 곡이 없음(PLAYLIST_GENERATE_NO_CANDIDATES)"이거나 "통근 프로필 없음"이다.
   if(error?.status===404&&step==='generate')setToast('지금 추천할 곡을 찾지 못했어요. 잠시 후 다시 시도해 주세요.');
   else setToast(error?.message||'통근 플레이리스트를 만들지 못했어요.');
  }
 };
 const finish=async()=>{
  if(!keptSongs.length){setToast('추천 음악을 한 곡 이상 선택해 주세요.');return}
  const removed=songs.filter(song=>!kept.includes(song.playlistTrackId)).map(song=>song.playlistTrackId);
  try{
   if(removed.length)await removeTracks.mutateAsync({playlistId:generated.id,playlistTrackIds:removed});
   setToast('통근 플레이리스트가 저장되었습니다!');nav('/library');
  }catch(error){setToast(error?.message||'곡을 정리하지 못했어요.')}
 };
 const toggle=id=>setKept(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);
 const changeRoute=(setter)=>(value)=>{setter(value);setGenerated(null)};


 const timeText=route.isFetching?'계산 중...':route.isError?'소요시간을 계산하지 못했어요':minutes!=null?`${minutes}분`:'출발지와 도착지를 골라 주세요';

 return (
  <div className="page">
   <PageHeader title="통근 플레이리스트" onBack={()=>nav('/library')}/>
   <div className="form">
    <div className="route-form">
     <label className="form-field">
      <span>출발지</span>
      <PlaceInput value={origin} onChange={changeRoute(setOrigin)} ariaLabel="출발지" placeholder="예: 강남역"/>
     </label>
     <label className="form-field">
      <span>도착지</span>
      <PlaceInput value={destination} onChange={changeRoute(setDestination)} ariaLabel="도착지" placeholder="예: 판교역"/>
     </label>
     <button className="icon-button swap-route" onClick={()=>{setOrigin(destination);setDestination(origin);setGenerated(null)}} aria-label="출발 도착 교환">
      <ArrowDownUp size={20}/>
     </button>
    </div>
    <label className="form-field">
     <span>교통수단</span>
     <Select value={transport} options={TRANSPORT_OPTIONS} onValueChange={changeRoute(setTransport)} ariaLabel="교통수단"/>
    </label>
    <p className="travel-time">
     <span>예상 이동 시간</span>
     <strong>{timeText}</strong>
    </p>
   </div>
   <Section
    title="오늘의 통근 음악"
    action={generated&&(
     <button className="text-button" onClick={()=>playCollection(keptSongs)} disabled={!keptSongs.length}>
      <Play size={15} fill="currentColor"/> 재생
     </button>
    )}
   >
    {generated&&<p className="list-count">{keptSongs.length}곡 · 총 {durationLabel(totalTime(keptSongs))}</p>}
    {songs.map((s,i)=>{
     const isKept=kept.includes(s.playlistTrackId);
     return (
      <div className="list-row song-row" key={s.playlistTrackId}>
       <b className="song-rank">{i+1}</b>
       <img className="cover" src={s.cover} alt=""/>
       <div className="row-text">
        <strong>{s.title}</strong>
        <span>{s.artist} · {secondsToTime(s.duration)}</span>
       </div>
       <button className={`icon-button add-button ${isKept?'added':''}`} onClick={()=>toggle(s.playlistTrackId)} aria-pressed={isKept} aria-label={`${s.title} 선택`}>
        {isKept?<Check size={20}/>:<Plus size={20}/>}
       </button>
      </div>
     );
    })}
    {!generated&&<p className="empty-state">{generate.isPending?'날씨와 시간대에 맞는 곡을 고르는 중...':'날씨, 시간대, 주변 인기곡을 반영해 곡을 골라 드려요.'}</p>}
    {generated&&<p className="form-note">추천 플레이리스트는 이미 라이브러리에 만들어졌어요. 빼고 싶은 곡은 체크를 해제하고 저장하세요.</p>}
   </Section>
   <Button onClick={generated?finish:recommend} disabled={isBusy}>
    {isBusy?'처리 중...':generated?'통근 플레이리스트 저장':'통근 음악 추천 받기'}
   </Button>
  </div>
 );
}
