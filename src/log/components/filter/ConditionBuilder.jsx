import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { getActiveFormatRuleFields } from '../../../api/log/formatApi';
import { createFilterRule } from '../../../api/log/filterApi';
import { toastError } from '../../../utils/errorMessage';

const operatorOptions = ['>', '<', '>=', '<=', '==', '!=', 'Equals'];

const ConditionBuilder = ({ onClose, processId }) => {
    const [fieldList, setFieldList] = useState([]);
    const [name, setName] = useState('');
    const [active, setActive] = useState(false);
    const [tokens, setTokens] = useState([
        { type: 'condition', field: '', operator: '>', value: '', groupId: 0 }
    ]);

    useEffect(() => {
        const load = async () => {
            try {
                const { data } = await getActiveFormatRuleFields(processId);
                setFieldList(data.result.fields);
            } catch {
                // 에러 시 빈 목록 유지
            }
        };
        load();
    }, [processId]);

    const addCondition = () => {
        const groupId = Date.now();
        setTokens([
            ...tokens,
            { type: 'operator', value: '&&', groupId },
            { type: 'condition', field: fieldList[0], operator: '>', value: '', groupId }
        ]);
    };

    const addParenAndConditionWithAnd = () => {
        const groupId = Date.now();
        setTokens([
            ...tokens,
            { type: 'operator', value: '&&', groupId },
            { type: 'left-paren', groupId },
            { type: 'condition', field: fieldList[0], operator: '>', value: '', groupId }
        ]);
    };

    const addRightParen = () => {
        const groupId = Date.now();
        setTokens([
            ...tokens,
            { type: 'right-paren', groupId }
        ]);
    };

    const deleteGroup = (groupId) => {
        setTokens(tokens.filter(token => token.groupId !== groupId));
    };

    const updateToken = (index, key, value) => {
        const updated = { ...tokens[index], [key]: value };
        const newTokens = [...tokens];
        newTokens[index] = updated;
        setTokens(newTokens);
    };

    const moveGroup = (groupId, direction) => {
        const groups = getGroups(tokens);
        const idx = groups.findIndex(g => g[0].groupId === groupId);
        if (idx < 0) return;

        const newGroups = [...groups];
        if (direction === 'up' && idx > 1) {
            [newGroups[idx - 1], newGroups[idx]] = [newGroups[idx], newGroups[idx - 1]];
        } else if (direction === 'down' && idx < newGroups.length - 1) {
            [newGroups[idx + 1], newGroups[idx]] = [newGroups[idx], newGroups[idx + 1]];
        }

        setTokens(newGroups.flat());
    };

    const buildExpression = () => {
        return tokens
            .map((token) => {
                switch (token.type) {
                    case 'condition':
                        if (token.operator === 'Equals') {
                            return `${token.field}.equalsIgnoreCase("${token.value}")`;
                        }
                        return `${token.field} ${token.operator} ${token.value}`;
                    case 'operator':
                        return ` ${token.value} `;
                    case 'left-paren':
                        return '(';
                    case 'right-paren':
                        return ')';
                    default:
                        return '';
                }
            })
            .join('');
    };

    const validateParentheses = () => {
        let balance = 0;
        for (const token of tokens) {
            if (token.type === 'left-paren') balance++;
            if (token.type === 'right-paren') balance--;
            if (balance < 0) return false;
        }
        return balance === 0;
    };

    const handleSubmit = async (e) => {
        if (!validateParentheses()) {
            toast.error("❌ 괄호 짝이 맞지 않습니다.");
            return;
        }

        const hasInvalid = tokens.some(token =>
            token.type === 'condition' &&
            (token.field === '' || token.operator === '' || token.value === '')
        );
        if (hasInvalid) {
            toast.error('❌ 조건에 빈 값이 있습니다. 모든 필드, 연산자, 값을 입력해주세요.');
            return;
        }

        const conditions = toApiConditions(tokens);

        try {
            await createFilterRule(processId, { name, conditions, isActive: active });
            toast.success('필터 추가 성공');
            onClose();
        } catch (err) {
            toastError(err, '필터를 추가하지 못했어요.');
        }
    };

    return (
        <div className="text-start">
            <div className="mb-4">
                <label className="form-label fw-semibold">필터 이름</label>
                <input type="text" className="form-control" placeholder="filter name" value={name} onChange={e => setName(e.target.value)} />
            </div>

            <div className="mb-4">
                <label className="form-label fw-semibold">조건 추가</label>
                <div className="d-flex gap-2">
                    <button type="button" className="btn admin-btn admin-btn-outline admin-btn-sm" onClick={addParenAndConditionWithAnd}>( + 조건</button>
                    <button type="button" className="btn admin-btn admin-btn-outline admin-btn-sm" onClick={addRightParen}>)</button>
                    <button type="button" className="btn admin-btn admin-btn-outline admin-btn-sm" onClick={addCondition}>조건</button>
                </div>
            </div>

            <div className="bg-light rounded-4 shadow-sm p-3 mb-4 log-expression-box">
                <strong className="me-2">현재 표현식:</strong>
                <code className="text-break log-expression-code">{buildExpression()}</code>
            </div>

            <div className="admin-section-box p-3">
                <div className="mb-2 d-flex align-items-center">
                    <i className="bi bi-funnel fs-5 me-2 text-primary"></i>
                    <span className="fw-semibold">조건 목록</span>
                </div>
            {getGroups(tokens).map((group, idx) => {
                const groupId = group[0].groupId;
                return (
                    <div key={groupId}>
                        <div>
                            {group.map((t, i) => {
                                const tokenIndex = tokens.findIndex(tok => tok === t);

                                if (t.type === 'operator') {
                                    return (
                                        <div className="w-100 text-center mb-2" key={i}>
                                            <button
                                                className="btn admin-btn admin-btn-outline admin-btn-sm px-4"
                                                onClick={() =>
                                                    updateToken(tokenIndex, 'value', t.value === '&&' ? '||' : '&&')
                                                }
                                            >
                                                {t.value === '&&' ? 'AND' : 'OR'}
                                            </button>
                                        </div>
                                    );
                                }

                                if (t.type === 'left-paren') {
                                    const nextToken = group[i + 1];
                                    if (nextToken?.type === 'condition') {
                                        const condIndex = tokens.findIndex(tok => tok === nextToken);
                                        return (
                                            <div className="d-flex align-items-center py-2 border-bottom log-condition-row px-2" key={i}>
                                                <span className="fs-4 fw-bold text-primary me-2">(</span>
                                                <select className="form-select me-2 log-select-field"
                                                    value={nextToken.field}
                                                    onChange={(e) => updateToken(condIndex, 'field', e.target.value)}>
                                                    <option value="">필드 선택</option>
                                                    {fieldList.map((f) => <option key={f} value={f}>{f}</option>)}
                                                </select>
                                                <select className="form-select me-2 log-select-operator"
                                                    value={nextToken.operator}
                                                    onChange={(e) => updateToken(condIndex, 'operator', e.target.value)}>
                                                    {operatorOptions.map((op) => <option key={op} value={op}>{op}</option>)}
                                                </select>
                                                <input type="text" className="form-control me-2 log-input-value"
                                                    value={nextToken.value}
                                                    onChange={(e) => updateToken(condIndex, 'value', e.target.value)} />
                                                {groupId !== 0 && (
                                                    <>
                                                        <button className="btn admin-btn-icon admin-btn-danger me-2" onClick={() => deleteGroup(groupId)} title="삭제">✕</button>
                                                        <button className="btn admin-btn-icon admin-btn-ghost me-1" onClick={() => moveGroup(groupId, 'up')} title="위로">⬆</button>
                                                        <button className="btn admin-btn-icon admin-btn-ghost" onClick={() => moveGroup(groupId, 'down')} title="아래로">⬇</button>
                                                    </>
                                                )}
                                            </div>
                                        );
                                    }
                                }

                                if (t.type === 'condition' && group[i - 1]?.type !== 'left-paren') {
                                    return (
                                        <div className="d-flex align-items-center py-2 border-bottom log-condition-row px-2" key={i}>
                                            <select className="form-select me-2 log-select-field"
                                                value={t.field}
                                                onChange={(e) => updateToken(tokenIndex, 'field', e.target.value)}>
                                                <option value="">필드 선택</option>
                                                {fieldList.map((f) => <option key={f} value={f}>{f}</option>)}
                                            </select>
                                            <select className="form-select me-2 log-select-operator"
                                                value={t.operator}
                                                onChange={(e) => updateToken(tokenIndex, 'operator', e.target.value)}>
                                                {operatorOptions.map((op) => <option key={op} value={op}>{op}</option>)}
                                            </select>
                                            <input type="text" className="form-control me-2 log-input-value"
                                                value={t.value}
                                                onChange={(e) => updateToken(tokenIndex, 'value', e.target.value)} />
                                            {groupId !== 0 && (
                                                <>
                                                    <button className="btn admin-btn-icon admin-btn-danger me-2" onClick={() => deleteGroup(groupId)} title="삭제">✕</button>
                                                    <button className="btn admin-btn-icon admin-btn-ghost me-1" onClick={() => moveGroup(groupId, 'up')} title="위로">⬆</button>
                                                    <button className="btn admin-btn-icon admin-btn-ghost" onClick={() => moveGroup(groupId, 'down')} title="아래로">⬇</button>
                                                </>
                                            )}
                                        </div>
                                    );
                                }

                                if (t.type === 'right-paren') {
                                    return (
                                        <div className="d-flex align-items-center py-2 border-bottom log-condition-row px-2" key={i}>
                                            <span className="fs-4 fw-bold text-primary me-2">)</span>
                                            {groupId !== 0 && (
                                                <>
                                                    <button className="btn admin-btn-icon admin-btn-danger me-2" onClick={() => deleteGroup(groupId)} title="삭제">✕</button>
                                                    <button className="btn admin-btn-icon admin-btn-ghost me-1" onClick={() => moveGroup(groupId, 'up')} title="위로">⬆</button>
                                                    <button className="btn admin-btn-icon admin-btn-ghost" onClick={() => moveGroup(groupId, 'down')} title="아래로">⬇</button>
                                                </>
                                            )}
                                        </div>
                                    );
                                }

                                return null;
                            })}
                        </div>
                    </div>
                );
            })}
            </div>

            <div className="admin-form-footer">
                <button
                    className={`btn btn-sm admin-toggle ${active ? 'admin-toggle-on' : 'admin-toggle-off'}`}
                    onClick={() => setActive(!active)}
                    type="button"
                >
                    활성화: {active ? "ON" : "OFF"}
                </button>
                <div className="admin-form-footer-actions">
                    <button type="button" className="btn admin-btn admin-btn-outline" onClick={onClose}>닫기</button>
                    <button type="button" className="btn admin-btn admin-btn-primary" onClick={handleSubmit}>추가</button>
                </div>
            </div>
        </div>
    );
};

function getGroups(tokens) {
    const groups = [];
    let current = [];
    tokens.forEach((t) => {
        if (current.length === 0 || t.groupId === current[0].groupId) {
            current.push(t);
        } else {
            groups.push(current);
            current = [t];
        }
    });
    if (current.length) groups.push(current);
    return groups;
}

function inferValueType(value, operator) {
    if (operator === 'Equals') {
        return 'STRING';
    }
    if (value === 'true' || value === 'false') {
        return 'BOOLEAN';
    }
    if (/^-?\d+$/.test(value)) {
        return 'INT';
    }
    if (/^-?\d*\.\d+$/.test(value)) {
        return 'DOUBLE';
    }
    return 'STRING';
}

export function toApiConditions(tokens) {
    return tokens.map(token => {
        switch (token.type) {
            case 'condition':
                return {
                    type: 'condition',
                    groupId: token.groupId,
                    field: token.field,
                    operator: token.operator,
                    value: token.value,
                    valueType: inferValueType(token.value, token.operator),
                };
            case 'operator':
                return { type: 'operator', groupId: token.groupId, value: token.value };
            case 'left-paren':
                return { type: 'left-paren', groupId: token.groupId };
            case 'right-paren':
                return { type: 'right-paren', groupId: token.groupId };
            default:
                return null;
        }
    }).filter(Boolean);
}

export default ConditionBuilder;
