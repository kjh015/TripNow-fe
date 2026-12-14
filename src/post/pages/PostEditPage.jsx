import { useNavigate, useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { getPost } from '../../api/postSearchApi';
import { updatePost, deletePost, getPresignedUrl } from '../../api/postApi';
import useAlert from '../../hooks/useAlert';
import PostForm from '../components/PostForm';
import {
    CATEGORY_LABEL_TO_CODE, CATEGORY_CODE_TO_LABEL,
    REGION_LABEL_TO_CODE, REGION_CODE_TO_LABEL,
} from '../../constants/categoryRegion';
import { trackPostUpdate, trackPostRemove } from '../../analytics/events';
import { mergePost, getPendingPost, recordPostWrite, recordPostDelete } from '../../utils/pendingWrites';
import { toastError } from '../../utils/errorMessage';
import ErrorState from '../../components/state/ErrorState';
import StateViewLink from '../../components/state/StateViewLink';
import { ERROR_KIND } from '../../constants/errorMessages';

const IMAGE_BASE_URL = process.env.REACT_APP_IMAGE_BASE_URL || '';

const buildSafeFileName = (originalName) => {
    const ext = originalName.includes('.') ? originalName.split('.').pop().toLowerCase() : 'jpg';
    return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
};

const uploadImageToS3 = async (file) => {
    const { data } = await getPresignedUrl(buildSafeFileName(file.name), file.type);
    const { url, imageKey } = data.result;
    const res = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': file.type },
        body: file,
    });
    if (!res.ok) {
        throw new Error(`이미지 업로드 실패 (status: ${res.status})`);
    }
    return imageKey;
};

const PostEditPage = () => {
    const [searchParams] = useSearchParams();
    const postId = searchParams.get('postId');
    const navigate = useNavigate();
    const [post, setPost] = useState({
        title: '',
        content: '',
        travelPlace: '',
        address: '',
        category: '',
        region: '',
    });
    // 기존 이미지: { imageKey, sortOrder }[]
    const [existingImages, setExistingImages] = useState([]);
    const [newImageFiles, setNewImageFiles] = useState([]);
    const [newImagePreviews, setNewImagePreviews] = useState([]);
    const [uploading, setUploading] = useState(false);
    // 수정할 글을 불러오지 못하면 빈 폼 대신 오류 화면을 보여 준다 (빈 값으로 저장되는 것을 막는다)
    const [loadError, setLoadError] = useState(null);
    const { alert, showAlert } = useAlert(500);

    const applyPost = (postData) => {
        setPost({
            title: postData.title,
            content: postData.content,
            travelPlace: postData.travelPlace,
            address: postData.address,
            category: CATEGORY_CODE_TO_LABEL[postData.category] ?? postData.category,
            region: REGION_CODE_TO_LABEL[postData.region] ?? postData.region,
        });
        setExistingImages(postData.images || []);
    };

    const loadPost = async () => {
        setLoadError(null);
        try {
            const { data } = await getPost(postId);
            // 방금 수정·삭제한 내용이 검색에 반영되기 전이면 기록으로 보여 준다. 삭제 기록이 이기면 없는 글로 본다
            const postData = mergePost(data.result);
            if (!postData) {
                setLoadError({ kind: ERROR_KIND.NOT_FOUND });
                return;
            }
            applyPost(postData);
        } catch (err) {
            // 방금 작성한 글은 검색에 반영되기 전까지 404다. 작성 기록이 있으면 그 값으로 채운다
            const pending = err.response?.status === 404 ? getPendingPost(postId) : null;
            if (pending) {
                applyPost(pending);
                return;
            }
            setLoadError({ error: err, kind: err.response?.status === 404 ? ERROR_KIND.NOT_FOUND : null });
        }
    };

    const removePost = async () => {
        try {
            const { data } = await deletePost(postId);
            recordPostDelete(data.result);
            trackPostRemove({
                postId,
                category: CATEGORY_LABEL_TO_CODE[post.category] ?? post.category,
                region: REGION_LABEL_TO_CODE[post.region] ?? post.region,
            });
            showAlert("삭제 성공", "success");
            setTimeout(() => navigate('/post/list'), 500);
        } catch (err) {
            toastError(err, "게시글을 삭제하지 못했어요.");
        }
    };

    useEffect(() => {
        const nickname = localStorage.getItem("nickname");
        if (!nickname) {
            showAlert("로그인이 필요합니다.", "danger");
            setTimeout(() => navigate(-1), 500);
            return;
        }
        loadPost();
    }, [postId]);

    const handleChange = (e) => {
        const { id, value } = e.target;
        setPost(prev => ({ ...prev, [id]: value }));
    };

    const handleCategorySelect = (cat) => {
        setPost(prev => ({ ...prev, category: cat }));
    };

    const handleRegionChange = (regionValue) => {
        setPost(prev => ({ ...prev, region: regionValue }));
    };

    const handleNewImageChange = (e) => {
        const files = Array.from(e.target.files);
        const existingNames = new Set(newImageFiles.map(f => f.name));
        const newFiles = files.filter(f => !existingNames.has(f.name));
        setNewImageFiles(prev => [...prev, ...newFiles]);
        setNewImagePreviews(prev => [...prev, ...newFiles.map(file => URL.createObjectURL(file))]);
    };

    const handleExistingImageRemove = (idx) => {
        setExistingImages(prev => prev.filter((_, i) => i !== idx));
    };

    const handleNewImageRemove = (idx) => {
        setNewImageFiles(prev => prev.filter((_, i) => i !== idx));
        setNewImagePreviews(prev => prev.filter((_, i) => i !== idx));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setUploading(true);
        try {
            const uploadedImageKeys = await Promise.all(newImageFiles.map(uploadImageToS3));
            // 이미지 정렬 순서는 배열 순서 자체로 전달 (기존 이미지 → 신규 이미지 순)
            const images = [...existingImages.map((img) => img.imageKey), ...uploadedImageKeys];
            const category = CATEGORY_LABEL_TO_CODE[post.category] ?? post.category;
            const region = REGION_LABEL_TO_CODE[post.region] ?? post.region;
            const { data } = await updatePost(postId, {
                ...post,
                category,
                region,
                images,
            });
            // 검색에 반영되기 전에도 수정한 내용이 보이도록 응답(저장된 게시글 전체)을 기록하고 그 글의 상세로 이동한다
            recordPostWrite(data.result);
            trackPostUpdate({ postId, category, region });
            showAlert("글 수정이 완료되었습니다.", "success");
            setTimeout(() => navigate(`/post/detail?postId=${postId}`, { replace: true }), 500);
        } catch (err) {
            toastError(err, "글을 수정하지 못했어요.");
        } finally {
            setUploading(false);
        }
    };

    const imageSection = (
        <div className="mb-4">
            <label className="form-label fw-semibold">
                사진 첨부 <span className="text-secondary post-image-hint">(여러 장 첨부 가능)</span>
            </label>
            <div className="bg-light rounded-4 p-3 px-4 border">
                <input type="file" accept="image/*" multiple onChange={handleNewImageChange} className="form-control mb-3" />
                <div className="d-flex flex-wrap gap-3">
                    {existingImages.map((img, idx) => (
                        <div key={`exist-${idx}`} className="position-relative">
                            <img
                                src={`${IMAGE_BASE_URL}/${img.imageKey}`}
                                alt={`existing-${idx}`}
                                className="post-image-preview"
                            />
                            <button
                                type="button" className="btn btn-danger btn-sm post-image-remove-btn"
                                onClick={() => handleExistingImageRemove(idx)}
                            >×</button>
                        </div>
                    ))}
                    {newImagePreviews.map((src, idx) => (
                        <div key={`new-${idx}`} className="position-relative">
                            <img
                                src={src}
                                alt={`new-${idx}`}
                                className="post-image-preview"
                            />
                            <button
                                type="button" className="btn btn-danger btn-sm post-image-remove-btn"
                                onClick={() => handleNewImageRemove(idx)}
                            >×</button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );

    if (loadError) {
        const notFound = loadError.kind === ERROR_KIND.NOT_FOUND;
        return (
            <div className="post-viewport">
                <div className="container py-5 mt-5">
                    <ErrorState
                        error={loadError.error}
                        kind={loadError.kind}
                        title={notFound ? "게시글을 찾을 수 없어요" : "수정할 게시글을 불러오지 못했어요"}
                        description={notFound ? "삭제되었거나 존재하지 않는 게시글이에요." : undefined}
                        onRetry={notFound ? undefined : loadPost}
                        action={<StateViewLink to="/post/list" icon="bi-list">목록으로</StateViewLink>}
                    />
                </div>
            </div>
        );
    }

    return (
        <PostForm
            post={post}
            mode="edit"
            onChange={handleChange}
            onCategorySelect={handleCategorySelect}
            onRegionChange={handleRegionChange}
            onSubmit={handleSubmit}
            onDelete={removePost}
            imageSection={imageSection}
            alert={alert}
            submitDisabled={uploading}
        />
    );
};

export default PostEditPage;
