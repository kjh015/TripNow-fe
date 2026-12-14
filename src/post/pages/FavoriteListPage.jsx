import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { getMyLikes } from '../../api/likeApi';

import LoadingSpinner from "../../components/LoadingSpinner";
import ErrorState from "../../components/state/ErrorState";
import EmptyState from "../../components/state/EmptyState";
import StateViewLink from "../../components/state/StateViewLink";
import useAlert from "../../hooks/useAlert";
import PostListCard from "../components/PostListCard";

const FavoriteListPage = () => {
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const nickname = localStorage.getItem("nickname");
    const { alert, showAlert } = useAlert();
    const navigate = useNavigate();
    const isLoggedIn = !!localStorage.getItem('accessToken');

    useEffect(() => {
        getFavoriteList();
    }, []);

    const goToWrite = () => {
        if (isLoggedIn) {
            navigate("/post/write");
        } else {
            showAlert("로그인 필요", "danger");
        }
    };

    const getFavoriteList = async () => {
        setLoading(true);
        setError(null);
        try {
            const { data } = await getMyLikes();
            setPosts(data.result.content);
        } catch (e) {
            setError(e);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-vh-100 py-4 mypage-list-page">
            <div className="container py-3 mypage-list-container">
                <div className="d-flex justify-content-between align-items-center mb-4">
                    <div>
                        <h3 className="fw-bold mb-1 page-title">
                            찜 목록
                        </h3>
                    </div>
                </div>
                {loading ? (
                    <LoadingSpinner minHeight={140} />
                ) : error ? (
                    <ErrorState error={error} onRetry={getFavoriteList} />
                ) : posts.length === 0 ? (
                    <EmptyState
                        icon="bi-heart"
                        title="찜한 여행지가 없습니다"
                        description="마음에 드는 여행지를 찜하면 여기에 모아 둘게요."
                        action={<StateViewLink to="/post/list" icon="bi-compass" primary>여행지 둘러보기</StateViewLink>}
                    />
                ) : (
                    <div className="d-flex flex-column gap-4">
                        {posts.map((post) => (
                            <PostListCard key={post.postId} post={post} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default FavoriteListPage;
