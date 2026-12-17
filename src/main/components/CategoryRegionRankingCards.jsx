import React from 'react';
import MainPageCard from './MainPageCard/MainPageCard';
import PropTypes from 'prop-types';
import RankingFallback from './RankingFallback';
import { RANKING_STATUS } from '../../constants/ranking';

const cardHeight = 200;

const CategoryRegionRankingCards = ({ top5Data, status, onRetry, label }) => {
    // 대기 중·연결 실패·빈 결과면 카드 대신 상태 화면 (상단 게시글 랭킹과 겹쳐 보이지 않게 작은 크기로)
    if (status !== RANKING_STATUS.READY || !top5Data || top5Data.length === 0) {
        return (
            <RankingFallback
                status={status}
                isEmpty={!top5Data || top5Data.length === 0}
                onRetry={onRetry}
                loadingText={`${label} 순위를 불러오는 중...`}
                minHeight={cardHeight + 80}
                size="inline"
            />
        );
    }

    // 데이터 있는 만큼 카드 렌더링
    return (
        <div className="mainpage-ranking-cards-row">
            {top5Data.map((data, idx) => (
                <div key={idx}>
                    <div className="mainpage-ranking-cards-card">
                        <MainPageCard
                            variant="category"
                            data={data.region || data.category}
                            type={data.region ? "region" : "category"}
                            rank={idx + 1}
                        />
                    </div>
                    <div className="mainpage-ranking-cards-badge">
                        <span>
                            Score: {data.score?.toFixed(1) ?? 0}
                        </span>
                    </div>
                </div>
            ))}
        </div>
    );
};

CategoryRegionRankingCards.propTypes = {
    top5Data: PropTypes.arrayOf(PropTypes.object).isRequired,
    status: PropTypes.oneOf(Object.values(RANKING_STATUS)).isRequired,
    onRetry: PropTypes.func.isRequired,
    /** 상태 문구에 쓰는 이름 (카테고리·지역) */
    label: PropTypes.string.isRequired,
};

export default CategoryRegionRankingCards;
