import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import ErrorState from './ErrorState';
import ErrorBoundary from '../ErrorBoundary';
import { ERROR_KIND, ERROR_MESSAGES } from '../../constants/errorMessages';

jest.mock('../../analytics/events', () => ({ trackError: jest.fn() }));

const networkError = { isAxiosError: true, code: 'ERR_NETWORK', request: {}, message: 'Network Error' };

describe('ErrorState', () => {
  test('오류 종류에 맞는 제목·설명을 보여 주고 원문 메시지는 숨긴다', () => {
    render(<ErrorState error={networkError} />);
    expect(screen.getByText(ERROR_MESSAGES[ERROR_KIND.NETWORK].title)).toBeInTheDocument();
    expect(screen.getByText(ERROR_MESSAGES[ERROR_KIND.NETWORK].description)).toBeInTheDocument();
    expect(screen.queryByText('Network Error')).not.toBeInTheDocument();
  });

  test('onRetry가 있으면 다시 시도 버튼을 단다', () => {
    const onRetry = jest.fn();
    render(<ErrorState error={networkError} onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: /다시 시도/ }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('ErrorBoundary', () => {
  test('렌더 오류가 나면 새로고침·홈 이동 화면을 보여 준다', () => {
    const Crash = () => {
      throw new Error('boom');
    };
    jest.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <Crash />
      </ErrorBoundary>
    );
    expect(screen.getByText('화면을 표시하지 못했어요')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /새로고침/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /홈으로/ })).toHaveAttribute('href', '/');
    console.error.mockRestore();
  });
});
