// [Composition API]
import { ref, computed } from 'vue';

/**
 * 녹음 파일 목록 조회, 선택, 다운로드, 파일명 파싱을 담당하는 composable입니다.
 * @returns {Object} 녹음 파일 관련 상태 및 조작 함수
 */
export function useRecordings() {
  // ==================== 상태 ====================

  const recordings         = ref([]);   // 서버에서 가져온 파일명 배열 (내림차순 정렬)
  const selectedRecordings = ref([]);   // 체크박스로 선택된 파일명 배열
  const isRefreshing       = ref(false); // 새로고침 버튼 스피닝 애니메이션 진행 여부
  const isLoading          = ref(false); // 최초/목록 로딩 상태
  const errorMessage       = ref('');   // API 조회 실패 메시지
  const lastUpdated        = ref('');   // 마지막 목록 조회 시간 (HH:MM:SS)

  // ==================== Computed ====================

  const isAllSelected = computed({
    get: () => recordings.value.length > 0 && selectedRecordings.value.length === recordings.value.length,
    set: (value) => {
      selectedRecordings.value = value ? [...recordings.value] : [];
    }
  });

  const isIndeterminate = computed(() =>
    selectedRecordings.value.length > 0 && selectedRecordings.value.length < recordings.value.length
  );

  const parsedRecordings = computed(() =>
    recordings.value.map(filename => ({
      filename,
      datetime: parseFileDatetime(filename)
    }))
  );

  // ==================== 함수 ====================

  async function loadRecordings() {
    if (isRefreshing.value) return;

    isRefreshing.value = true;
    if (recordings.value.length === 0) {
      isLoading.value = true;
    }
    errorMessage.value = '';

    try {
      const response = await fetch('/api/recordings/list');
      if (!response.ok) {
        throw new Error(`서버 응답 오류: ${response.status}`);
      }
      const files = await response.json();
      recordings.value = files.sort().reverse();
      selectedRecordings.value = [];
      lastUpdated.value = getCurrentTimeString();
    } catch (error) {
      console.error('녹음 파일 목록 로드 오류:', error);
      errorMessage.value = '녹음 파일 목록을 불러오지 못했습니다. 서버 연결 상태를 확인한 뒤 다시 시도해주세요.';
    } finally {
      isLoading.value = false;
      setTimeout(() => { isRefreshing.value = false; }, 700);
    }
  }

  function downloadFile(filename) {
    const link = document.createElement('a');
    link.href = '/api/recordings/' + encodeURIComponent(filename);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function downloadSelected() {
    if (selectedRecordings.value.length === 0) return;
    selectedRecordings.value.forEach(filename => downloadFile(filename));
  }

  function parseFileDatetime(filename) {
    const base = filename.replace(/\.wav$/i, '');
    const parts = base.split('-');

    if (parts.length < 2) {
      return { date: filename, time: '' };
    }

    const datePart = parts[0];
    const timePart = parts[1];

    if (datePart.length !== 8 || timePart.length !== 6 || !/^\d+$/.test(datePart) || !/^\d+$/.test(timePart)) {
      return { date: filename, time: '' };
    }

    const date = `${datePart.slice(0, 4)}-${datePart.slice(4, 6)}-${datePart.slice(6, 8)}`;
    const time = `${timePart.slice(0, 2)}:${timePart.slice(2, 4)}:${timePart.slice(4, 6)}`;

    return { date, time };
  }

  function getCurrentTimeString() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }

  return {
    recordings,
    selectedRecordings,
    isRefreshing,
    isLoading,
    errorMessage,
    lastUpdated,
    isAllSelected,
    isIndeterminate,
    parsedRecordings,
    loadRecordings,
    downloadFile,
    downloadSelected
  };
}
