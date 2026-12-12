import { HAS_ITS_KEY, HAS_KMA_KEY } from '../services/weatherApi';

export function Footer() {
  return (
    <footer className="mt-12 border-t border-slate-200 bg-white/70">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 text-sm text-slate-500 sm:px-6 md:grid-cols-3 lg:px-8">
        <div>
          <p className="font-extrabold text-slate-800">제주 맑음 대피소</p>
          <p className="mt-2 leading-relaxed">
            한라산을 사이에 두고 날씨가 크게 갈리는 제주의 국지성 날씨를 이용해, 비 오는 곳에서 가장 가까운 맑은 곳으로
            안내합니다.
          </p>
        </div>
        <div>
          <p className="font-extrabold text-slate-800">데이터 출처</p>
          <ul className="mt-2 space-y-1 leading-relaxed">
            <li>기상청 단기예보 조회서비스 — 초단기실황 · 초단기예보 · 단기예보 {HAS_KMA_KEY ? '(연결됨)' : '(키 미설정)'}</li>
            <li>국가교통정보센터(ITS) CCTV 오픈API {HAS_ITS_KEY ? '(연결됨)' : '(키 미설정)'}</li>
            <li>제주특별자치도 교통정보센터 CCTV (안내 링크)</li>
          </ul>
        </div>
        <div>
          <p className="font-extrabold text-slate-800">이용 안내</p>
          <ul className="mt-2 space-y-1 leading-relaxed">
            <li>시뮬레이션 모드의 수치는 실제 관측값이 아니에요.</li>
            <li>이동 시간은 권역 대표 지점 사이 평균 자동차 소요 시간이에요.</li>
            <li>산간·해안 날씨는 급변할 수 있으니 출발 전 CCTV로 한 번 더 확인하세요.</li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
