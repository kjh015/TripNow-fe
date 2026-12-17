import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Modal } from 'react-bootstrap';
import { getFormatRules } from '../../../api/log/formatApi';
import { formatDate } from '../../../utils/dateUtils';
import AdminPageHeader from '../../../admin/AdminPageHeader';
import AdminPipelineNav from '../../../admin/AdminPipelineNav';
import InputFormat from './InputFormat';
import DetailFormat from './DetailFormat';
import { toastError } from '../../../utils/errorMessage';
import AdminTableStatusRow from '../../../admin/AdminTableStatusRow';

const FormatManagement = ({ processId, processName, onMenuClick }) => {
    const [formatList, setFormatList] = useState([]);
    const [inputComp, setInputComp] = useState(false);
    const [detailComp, setDetailComp] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    // 이미 보이는 목록이 있는지 (getFormats는 useCallback이라 state 대신 ref로 본다)
    const hasListRef = useRef(false);

    const getFormats = useCallback(async () => {
        setLoading(true);
        try {
            const { data } = await getFormatRules(processId, { size: 100 });
            setFormatList(data.result.content);
            hasListRef.current = data.result.content.length > 0;
            setError(null);
        } catch (err) {
            setError(err);
            // 목록이 비어 있으면 표 자리에 오류 화면을 띄우고, 이미 보이는 목록이 있으면 그대로 두고 알리기만 한다
            if (hasListRef.current) toastError(err, "포맷 목록을 불러오지 못했어요.");
        } finally {
            setLoading(false);
        }
    }, [processId]);

    useEffect(() => { getFormats(); }, [inputComp, detailComp, getFormats]);

    return (
        <div className="log-page-spacer">
            <AdminPageHeader title="포맷 관리" badge={processName}>
                <button className="btn admin-btn admin-btn-primary" onClick={() => setInputComp(true)}>+ 포맷 추가</button>
            </AdminPageHeader>

            <AdminPipelineNav active="format" onNavigate={onMenuClick} />

            <div className="admin-table-card mb-4">
                <table className="table admin-table text-center align-middle mb-0">
                    <thead>
                        <tr>
                            <th className="log-col-10">ID</th>
                            <th className="text-start log-col-25">이름</th>
                            <th>생성 날짜</th>
                            <th>수정 날짜</th>
                            <th className="log-col-18">관리</th>
                        </tr>
                    </thead>
                    <tbody>
                        <AdminTableStatusRow
                            colSpan={5}
                            isEmpty={formatList.length === 0}
                            loading={loading}
                            error={error}
                            onRetry={getFormats}
                            emptyText="포맷이 없습니다."
                            loadingText="포맷 목록을 불러오는 중..."
                        />
                        {formatList.map(format => (
                            <React.Fragment key={format.formatRuleId}>
                                <tr>
                                    <td>{format.formatRuleId}</td>
                                    <td className="text-start">
                                        <span
                                            className="format-name-hover fw-bold"
                                            role="button"
                                            onClick={() => setDetailComp(detailComp === format.formatRuleId ? 0 : format.formatRuleId)}
                                        >
                                            {format.name}
                                        </span>
                                    </td>
                                    <td>{format.createdAt && formatDate(format.createdAt)}</td>
                                    <td>{format.updatedAt && formatDate(format.updatedAt)}</td>
                                    <td>
                                        <button className={`btn btn-sm admin-toggle ${format.isActive ? 'admin-toggle-on' : 'admin-toggle-off'}`}>
                                            {format.isActive ? 'ON' : 'OFF'}
                                        </button>
                                    </td>
                                </tr>
                                {detailComp === format.formatRuleId && (
                                    <tr className="admin-table-detail-row">
                                        <td colSpan="5" className="text-center">
                                            <DetailFormat
                                                onClose={() => setDetailComp(0)}
                                                formatId={format.formatRuleId}
                                            />
                                        </td>
                                    </tr>
                                )}
                            </React.Fragment>
                        ))}
                    </tbody>
                </table>
            </div>

            <Modal show={inputComp} onHide={() => setInputComp(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>포맷 추가</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <InputFormat onClose={() => setInputComp(false)} processId={processId} />
                </Modal.Body>
            </Modal>
        </div>
    );
};

export default FormatManagement;
