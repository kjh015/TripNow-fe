import React, { useEffect, useState } from 'react';
import { Modal } from 'react-bootstrap';
import { getFilterRules } from '../../../api/log/filterApi';
import { formatDate } from '../../../utils/dateUtils';
import AdminPageHeader from '../../../admin/AdminPageHeader';
import AdminPipelineNav from '../../../admin/AdminPipelineNav';
import DetailFilter from './DetailFilter';
import ConditionBuilder from './ConditionBuilder';
import { toastError } from '../../../utils/errorMessage';
import AdminTableStatusRow from '../../../admin/AdminTableStatusRow';

const FilterManagement = ({ processId, processName, onMenuClick }) => {
    const [filterList, setFilterList] = useState([]);
    const [detailComp, setDetailComp] = useState(0);
    const [builderComp, setBuilderComp] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const getFilters = async () => {
        setLoading(true);
        try {
            const { data } = await getFilterRules(processId, { size: 100 });
            setFilterList(data.result.content);
            setError(null);
        } catch (err) {
            setError(err);
            // 목록이 비어 있으면 표 자리에 오류 화면을 띄우고, 이미 보이는 목록이 있으면 그대로 두고 알리기만 한다
            if (filterList.length > 0) toastError(err, "필터 목록을 불러오지 못했어요.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { getFilters(); }, [processId, builderComp, detailComp]);

    return (
        <div className="log-page-spacer">
            <AdminPageHeader title="필터링 관리" badge={processName}>
                <button className="btn admin-btn admin-btn-primary" onClick={() => setBuilderComp(true)}>+ 필터 추가</button>
            </AdminPageHeader>

            <AdminPipelineNav active="filter" onNavigate={onMenuClick} />

            <div className="admin-table-card mb-4">
                <table className="table admin-table text-center align-middle mb-0">
                    <thead>
                        <tr>
                            <th className="log-col-10">ID</th>
                            <th className="text-start log-col-30">이름</th>
                            <th>생성 날짜</th>
                            <th>수정 날짜</th>
                            <th className="log-col-10">활성화</th>
                        </tr>
                    </thead>
                    <tbody>
                        <AdminTableStatusRow
                            colSpan={5}
                            isEmpty={filterList.length === 0}
                            loading={loading}
                            error={error}
                            onRetry={getFilters}
                            emptyText="필터가 없습니다."
                            loadingText="필터 목록을 불러오는 중..."
                        />
                        {filterList.map(filter => (
                            <React.Fragment key={filter.filterRuleId}>
                                <tr>
                                    <td>{filter.filterRuleId}</td>
                                    <td className="text-start">
                                        <span
                                            className="format-name-hover fw-bold"
                                            role="button"
                                            onClick={() => setDetailComp(detailComp === filter.filterRuleId ? 0 : filter.filterRuleId)}
                                            title={filter.name}
                                        >
                                            {filter.name}
                                        </span>
                                    </td>
                                    <td>{formatDate(filter.createdAt)}</td>
                                    <td>{formatDate(filter.updatedAt)}</td>
                                    <td>
                                        <button
                                            className={`btn btn-sm admin-toggle ${filter.isActive ? 'admin-toggle-on' : 'admin-toggle-off'}`}
                                        >
                                            {filter.isActive ? 'ON' : 'OFF'}
                                        </button>
                                    </td>
                                </tr>
                                {detailComp === filter.filterRuleId && (
                                    <tr className="admin-table-detail-row">
                                        <td colSpan="5" className="text-center">
                                            <DetailFilter
                                                onClose={() => setDetailComp(0)}
                                                filterId={filter.filterRuleId}
                                                processId={processId}
                                            />
                                        </td>
                                    </tr>
                                )}
                            </React.Fragment>
                        ))}
                    </tbody>
                </table>
            </div>

            <Modal show={builderComp} onHide={() => setBuilderComp(false)} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>필터 추가</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <ConditionBuilder onClose={() => setBuilderComp(false)} processId={processId} />
                </Modal.Body>
            </Modal>
        </div>
    );
};

export default FilterManagement;
