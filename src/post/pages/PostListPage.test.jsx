import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import PostListPage from './PostListPage';
import { getPostFeed } from '../../api/postSearchApi';
import { recordPostWrite } from '../../utils/pendingWrites';
import { trackError } from '../../analytics/events';
import { POST_LIST_MAX_RETRY, POST_LIST_RETRY_DELAY_MS } from '../../constants/post';

const DEFAULT_SEARCH = '?sort=modifiedDate&direction=desc';
let mockSearch = DEFAULT_SEARCH;

// CRA의 jest는 react-router 7의 exports 경로를 찾지 못해 필요한 훅만 대체한다
jest.mock(
  'react-router-dom',
  () => ({
    useLocation: () => ({ search: mockSearch }),
    useNavigate: () => jest.fn(),
  }),
  { virtual: true }
);
jest.mock('../../api/postSearchApi', () => ({ getPostFeed: jest.fn() }));
jest.mock('../../analytics/events', () => ({
  trackSearchResult: jest.fn(),
  trackListItemClick: jest.fn(),
  trackError: jest.fn(),
}));
jest.mock('../components/PostSearch', () => () => null);
jest.mock('../components/PostListCard', () => ({ post }) => <div>{post.title}</div>);

const feed = (titles, nextCursor) => ({
  data: {
    result: {
      content: titles.map((title) => ({ postId: title, title })),
      nextCursor,
      hasNext: Boolean(nextCursor),
    },
  },
});

let observers;

const scrollToEnd = async () => {
  await act(async () => {
    observers.at(-1).callback([{ isIntersecting: true }]);
  });
};

const renderPage = () => render(<PostListPage />);

describe('PostListPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSearch = DEFAULT_SEARCH;
    window.sessionStorage.clear();
    observers = [];
    window.IntersectionObserver = class {
      constructor(callback) {
        this.callback = callback;
        observers.push(this);
      }
      observe() {}
      disconnect() {}
    };
  });

  it('첫 조회는 cursor 없이 검색 조건을 보낸다', async () => {
    getPostFeed.mockResolvedValue(feed(['첫 글']));

    renderPage();

    expect(await screen.findByText('첫 글')).toBeInTheDocument();
    expect(getPostFeed).toHaveBeenCalledTimes(1);
    expect(getPostFeed).toHaveBeenCalledWith(
      expect.objectContaining({ sort: 'modifiedDate', direction: 'desc', cursor: undefined, size: 10 })
    );
  });

  it('목록 끝에 닿으면 nextCursor로 다음 건을 읽어 뒤에 붙인다', async () => {
    getPostFeed.mockResolvedValueOnce(feed(['첫 글'], 'c1')).mockResolvedValueOnce(feed(['둘째 글']));

    renderPage();
    await screen.findByText('첫 글');
    await scrollToEnd();

    expect(await screen.findByText('둘째 글')).toBeInTheDocument();
    expect(screen.getByText('첫 글')).toBeInTheDocument();
    expect(getPostFeed).toHaveBeenLastCalledWith(expect.objectContaining({ cursor: 'c1' }));
  });

  it('다음 응답에 이미 받은 글이 다시 오면 한 번만 보여 준다', async () => {
    getPostFeed
      .mockResolvedValueOnce(feed(['첫 글', '둘째 글'], 'c1'))
      .mockResolvedValueOnce(feed(['둘째 글', '셋째 글']));

    renderPage();
    await screen.findByText('첫 글');
    await scrollToEnd();

    expect(await screen.findByText('셋째 글')).toBeInTheDocument();
    expect(screen.getAllByText('둘째 글')).toHaveLength(1);
  });

  it('다음 건이 없으면 스크롤 감지를 걸지 않는다', async () => {
    getPostFeed.mockResolvedValue(feed(['첫 글']));

    renderPage();
    await screen.findByText('첫 글');

    expect(observers).toHaveLength(0);
  });

  it('추가 로드에 실패해도 읽어 둔 목록은 유지한다', async () => {
    getPostFeed
      .mockResolvedValueOnce(feed(['첫 글'], 'c1'))
      .mockRejectedValueOnce(Object.assign(new Error('Network Error'), { isAxiosError: true, code: 'ERR_NETWORK', request: {} }));

    renderPage();
    await screen.findByText('첫 글');
    await scrollToEnd();

    // 재시도가 남아 있으면 로딩으로 보여 준다. 원문 오류 메시지는 노출하지 않는다
    expect(await screen.findByText('데이터를 불러오는 중...')).toBeInTheDocument();
    expect(screen.queryByText(/Network Error/)).not.toBeInTheDocument();
    expect(screen.getByText('첫 글')).toBeInTheDocument();
  });

  it('자동 재시도 동안은 로딩만 보이고, 모두 실패하면 다시 시도 버튼을 보여 준다', async () => {
    jest.useFakeTimers();
    try {
      const networkError = Object.assign(new Error('Network Error'), { isAxiosError: true, code: 'ERR_NETWORK', request: {} });
      getPostFeed.mockRejectedValue(networkError);

      renderPage();
      // 재시도가 남아 있는 동안은 실패해도 첫 시도와 같은 로딩
      for (let attempt = 1; attempt <= POST_LIST_MAX_RETRY; attempt += 1) {
        await waitFor(() => expect(trackError).toHaveBeenCalledTimes(attempt));
        expect(screen.getByText('데이터를 불러오는 중...')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /다시 시도/ })).not.toBeInTheDocument();
        await act(async () => { jest.advanceTimersByTime(POST_LIST_RETRY_DELAY_MS); });
      }

      // 마지막 재시도까지 실패하면 오류 화면
      await waitFor(() => expect(trackError).toHaveBeenCalledTimes(POST_LIST_MAX_RETRY + 1));
      expect(await screen.findByText('서버와 연결할 수 없어요')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /다시 시도/ })).toBeEnabled();
      expect(screen.queryByText('데이터를 불러오는 중...')).not.toBeInTheDocument();
      expect(getPostFeed).toHaveBeenCalledTimes(POST_LIST_MAX_RETRY + 1);
    } finally {
      jest.useRealTimers();
    }
  });

  it('결과가 없으면 안내 문구를 보여 준다', async () => {
    getPostFeed.mockResolvedValue(feed([]));

    renderPage();

    await waitFor(() => expect(screen.getByText(/게시글이 없습니다/)).toBeInTheDocument());
  });

  describe('검색에 반영되기 전인 방금 쓴 글', () => {
    const recordCreated = () =>
      recordPostWrite(
        { postId: 'new', title: '방금 쓴 글', category: 'FOOD', region: 'SEOUL', createdAt: '2026-11-19T00:00:00Z', version: 0 },
        { created: true }
      );

    it('최신순·검색어 없음·필터 일치면 첫 페이지 맨 앞에 넣는다', async () => {
      mockSearch = '?sort=modifiedDate&direction=desc&category=음식';
      recordCreated();
      getPostFeed.mockResolvedValue(feed(['첫 글']));

      renderPage();

      await screen.findByText('첫 글');
      const titles = screen.getAllByText(/글$/).map((el) => el.textContent);
      expect(titles).toEqual(['방금 쓴 글', '첫 글']);
    });

    it.each([
      ['인기순', '?sort=popular&direction=desc'],
      ['오래된 순', '?sort=modifiedDate&direction=asc'],
      ['검색어 있음', '?sort=modifiedDate&direction=desc&keyword=경주'],
      ['카테고리 불일치', '?sort=modifiedDate&direction=desc&category=NATURE'],
      ['지역 불일치', '?sort=modifiedDate&direction=desc&region=부산'],
    ])('%s이면 넣지 않는다', async (_, search) => {
      mockSearch = search;
      recordCreated();
      getPostFeed.mockResolvedValue(feed(['첫 글']));

      renderPage();

      await screen.findByText('첫 글');
      expect(screen.queryByText('방금 쓴 글')).not.toBeInTheDocument();
    });

    it('다음 페이지에는 넣지 않는다', async () => {
      getPostFeed.mockResolvedValueOnce(feed(['첫 글'], 'c1')).mockResolvedValueOnce(feed(['둘째 글']));

      renderPage();
      await screen.findByText('첫 글');
      recordCreated();
      await scrollToEnd();

      expect(await screen.findByText('둘째 글')).toBeInTheDocument();
      expect(screen.queryByText('방금 쓴 글')).not.toBeInTheDocument();
    });
  });
});
