import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import AdminTableStatusRow from './AdminTableStatusRow';

const networkError = { isAxiosError: true, code: 'ERR_NETWORK', request: {} };

const renderRow = (props) => render(
  <table><tbody><AdminTableStatusRow colSpan={5} {...props} /></tbody></table>
);

describe('AdminTableStatusRow', () => {
  test('데이터가 없고 로딩 중이면 로딩 표시', () => {
    renderRow({ isEmpty: true, loading: true, loadingText: '프로세스 목록을 불러오는 중...' });
    expect(screen.getByText('프로세스 목록을 불러오는 중...')).toBeInTheDocument();
  });

  test('데이터가 없고 실패하면 표 자리에 오류 화면 + 다시 시도', () => {
    const onRetry = jest.fn();
    renderRow({ isEmpty: true, error: networkError, onRetry });
    expect(screen.getByText('서버와 연결할 수 없어요')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /다시 시도/ }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  test('성공했지만 비어 있으면 빈 결과 문구', () => {
    renderRow({ isEmpty: true, emptyText: '프로세스가 없습니다.' });
    expect(screen.getByText('프로세스가 없습니다.')).toBeInTheDocument();
  });

  test('보여 줄 데이터가 있으면 아무것도 그리지 않는다 (재조회 실패는 화면이 toast로 알림)', () => {
    const { container } = renderRow({ isEmpty: false, loading: true, error: networkError });
    expect(container.querySelector('tbody')).toBeEmptyDOMElement();
  });
});
