import React, { useState, useEffect } from "react";
import styled from "styled-components";
import { DatePicker, Select, Table, Button } from "antd";
import type { TablePaginationConfig } from "antd/es/table";
import { useUserInfo } from "@/react-query-hook";
import useApiClient from "@/api/ApiContainer";
import { useSeries } from "@/react-query-hook/useSeries";
import aiSolutions from "@/assets/aiSolutions.json";
import dayjs from "dayjs";
import { DeleteOutlined } from "@ant-design/icons";
import { createGlobalStyle } from "styled-components";
const { Option } = Select;

// antd 컴포넌트 스타일 오버라이드를 위한 global style 추가
const GlobalStyle = createGlobalStyle`
  .ant-picker {
    background-color: #1e2530;
    border: 1px solid #444;
    border-radius: 4px;
    width: 200px;
    
    &:hover, &:focus, &:focus-within {
      background-color: #2c3340;
    }

    &:hover, &.ant-picker-focused {
      border-color: #00aae7;
    }

    
    .ant-picker-input {
      > input {
        color: #d0d0d0;
        
        &::placeholder {
          color: #acafb8;
        }
      }
      
      .ant-picker-clear {
        background: #2c3340;
        color: #d0d0d0;
        
        &:hover {
          color: #00aae7;
        }
      }
    }
    
    .ant-picker-suffix {
      color: #d0d0d0;
    }

    .ant-picker-active-bar {
      background: #00aae7;
    }
  }

  // DatePicker 드롭다운 스타일
  .ant-picker-dropdown {
    background-color: #1e2530;
    border: 1px solid #444;
    
    .ant-picker-panel-container {
      background-color: #1e2530;
    }

    .ant-picker-header {
      color: #d0d0d0;
      border-bottom: 1px solid #444;
      
      button {
        color: #d0d0d0;
        
        &:hover {
          color: #00aae7;
        }
      }
    }

    .ant-picker-content {
      th {
        color: #acafb8;
      }
    }

    .ant-picker-cell {
      color: #d0d0d0;
      
      &-in-view {
        color: #d0d0d0;
        
        &.ant-picker-cell-selected .ant-picker-cell-inner {
          background: #00aae7;
        }
        
        &.ant-picker-cell-today .ant-picker-cell-inner::before {
          border: 1px solid #00aae7;
        }
      }
      
      &:hover .ant-picker-cell-inner {
        background: #2c3340;
      }
      
      &-disabled {
        color: #666;
        background: #252b37;
      }
    }
  }

  .ant-select {
    background-color: #1e2530;
    
    &:not(.ant-select-disabled) {
      &:hover .ant-select-selector {
        border-color: #00aae7 !important;
      }
      
      &.ant-select-focused .ant-select-selector {
        border-color: #00aae7 !important;
        box-shadow: 0 0 0 2px rgba(0, 170, 231, 0.2);
      }
    }
  }

  .ant-select-selector {
    &:after {
      color: #00aae7 !important;
    }
  }




  .ant-select-multiple {
    background-color: #1e2530;
    border: 1px solid #444;
    width: 200px !important;
    
    .ant-select-selector {
      background-color: #1e2530 !important;
      border: none !important;
      padding: 1px !important;
      
      .ant-select-selection-item {
        background-color: #2c3340;
        border: 1px solid #444;
        color: #d0d0d0;
        
        &:hover {
          background-color: #3f4859;
        }
        
        .ant-select-selection-item-remove {
          color: #d0d0d0;
          
          &:hover {
            color: #00aae7;
          }
        }
      }
      
      .ant-select-selection-search {
        margin-inline-start: 0 !important;
        
        input {
          color: #d0d0d0;
          
          &::placeholder {
            color: #acafb8;
          }
        }
      }
    }
    
    .ant-select-selection-placeholder {
      color: #acafb8;
    }
  }

  .ant-select-dropdown {
    background-color: #1e2530;
    border: 1px solid #444;
    padding: 4px;
    
    .ant-select-item {
      color: #d0d0d0;
      padding: 8px 12px;
      border-radius: 4px;
      
      &-option-selected {
        background-color: #2c3340;
        color: #00aae7;
      }
      
      &-option-active {
        background-color: #2c3340;
      }
      
      &:hover {
        background-color: #3f4859;
      }
    }
    
    .ant-select-empty {
      color: #acafb8;
    }
  }

  // 스크롤바 스타일링
  .ant-select-dropdown-content::-webkit-scrollbar,
  .ant-picker-content::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }

  .ant-select-dropdown-content::-webkit-scrollbar-track,
  .ant-picker-content::-webkit-scrollbar-track {
    background: #1e2530;
  }

  .ant-select-dropdown-content::-webkit-scrollbar-thumb,
  .ant-picker-content::-webkit-scrollbar-thumb {
    background: #3f4859;
    border-radius: 4px;
    
    &:hover {
      background: #4f5869;
    }
  }
`;

const Transactions = () => {
  const { data: userInfo } = useUserInfo();
  const [isEditing, setIsEditing] = useState(false);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [edittingTransactions, setEdittingTransactions] = useState<any[]>([]);
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [datasourceOwners, setDatasourceOwners] = useState<any[]>({});
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({
    aiSolution: "All",
    status: "All",
    date: null as string | null,
    organizations: [] as number[],
  });

  const apiClient = useApiClient();

  // super_admin인 경우 Organizations 데이터 로드
  useEffect(() => {
    if (userInfo?.role === "super_admin") {
      apiClient.get("/admin/organizations").then((res) => {
        setOrganizations(res.data.reverse());
        const _datasourceOwners: any = {};
        res.data.forEach((org: any) => {
          org.data_source_list.forEach((ds: any) => {
            if (!_datasourceOwners[ds.id]) _datasourceOwners[ds.id] = [];
            _datasourceOwners[ds.id].push(org.name);
          });
        });
        setDatasourceOwners(_datasourceOwners);
      });
    }
  }, [userInfo]);

  useEffect(() => {
    if (isEditing) {
      setEdittingTransactions([...transactions]);
    }
  }, [isEditing]);

  useEffect(() => {
    setTransactions([]);
    setPage(1);
  }, [filters]);

  // Transactions 데이터를 API에서 로드
  const loadTransactions = async () => {
    setLoading(true);
    try {
      // 필터 옵션과 페이지네이션 정보를 params로 전달
      const params: any = {
        page,
        limit: 100,
      };
      if (filters.aiSolution !== "All") {
        params.app_name = filters.aiSolution;
      }
      if (filters.status !== "All") {
        params.status = filters.status;
      }
      if (filters.date) {
        params.date = dayjs(filters.date).format("YYYYMMDD");
      }

      // admin인 경우 자신이 소속된 organization만 조회

      if (userInfo.role === "admin") {
        params.organization_ids = userInfo.organization_id;
      }
      // super_admin인 경우 organizations 필터 사용
      if (userInfo.role === "super_admin" && filters.organizations.length > 0) {
        params.organization_ids = filters.organizations.join(",");
      }

      const queryString = new URLSearchParams(params).toString();
      const response = await apiClient.get(
        `/admin/transactions?${queryString}`
      );

      // API의 응답 형식에 맞게 items와 total을 처리합니다.
      const _transactions = response.data.map((t: any) => {
        t.key = t.id;
        return t;
      });

      if (_transactions[0]?.id === transactions[0]?.id) {
        setTransactions(_transactions);
        setEdittingTransactions(_transactions);
      } else {
        setTransactions((t) => [
          ...t,
          ..._transactions.filter((_t) => !t.find((__t) => __t.id === _t.id)),
        ]);
        setEdittingTransactions((t) => [
          ...t,
          ..._transactions.filter((_t) => !t.find((__t) => __t.id === _t.id)),
        ]);
      }
    } catch (error) {
      console.error("Failed to load transactions:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    // const toDelete = edittingTransactions.filter((t) => !transactions.find((_t) => _t.id === t.id));

    const toDelete = transactions.filter(
      (t) => !edittingTransactions.find((_t) => _t.id === t.id)
    );
    const toUpdate = edittingTransactions.filter((t) =>
      transactions.find((_t) => _t.id === t.id)
    );

    const promises = [];
    toDelete.forEach((t) => {
      promises.push(apiClient.delete(`/admin/transactions/${t.id}`));
    });

    toUpdate.forEach((t) => {
      promises.push(apiClient.patch(`/admin/transactions/${t.id}`, t));
    });

    Promise.all(promises).then(() => {
      loadTransactions();
    });

    setIsEditing(false);
  };

  useEffect(() => {
    if (userInfo?.role !== "super_admin") return;
    loadTransactions();
  }, [userInfo, page, filters]);

  // Table 컬럼 정의 (Study, Input Series, Output Series는 SeriesCell 컴포넌트를 이용)
  let columns = [
    {
      title: "ID",
      dataIndex: "id",
      key: "id",
      width: "70px",
    },
    {
      title: "Organization",
      key: "organization",
      render: (_: any, record: any) => {
        const owners = datasourceOwners[record.data_source_id];
        return owners ? owners.join(", ") : "-";
      },
    },
    {
      title: "App",
      key: "app",
      width: "180px",
      render: (_: any, record: any) => {
        return record.process && Array.isArray(record.process)
          ? record.process.map((p: any) => p.app_name).join(", ")
          : "-";
      },
    },
    {
      title: "Status",
      key: "status",
      width: "120px",
      render: (_: any, record: any) => {
        if (isEditing) {
          return (
            <CellSelect
              value={record.status}
              onChange={(value) =>
                setEdittingTransactions(
                  edittingTransactions.map((t) =>
                    t.id === record.id ? { ...t, status: value } : t
                  )
                )
              }
            >
              <option value="SCHEDULED">SCHEDULED</option>
              <option value="IN PROGRESS">IN PROGRESS</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="FAILED">FAILED</option>
            </CellSelect>
          );
        }
        return record.status;
      },
    },
    {
      title: "Turnaround time",
      key: "turnaround_time",
      render: (_: any, record: any) => {
        let turnaround_time = "-";
        let processing_time = "-";
        if (record.status === "COMPLETED") {
          const scheduled = record.history.find((h) => h.status == "SCHEDULED");
          const in_progress = record.history.find(
            (h) => h.status == "IN PROGRESS"
          );
          const completed = record.history.find((h) => h.status == "COMPLETED");

          if (scheduled && completed) {
            const seconds = dayjs(completed.datetime).diff(
              dayjs(scheduled.datetime),
              "seconds"
            );
            turnaround_time = `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
          }
          if (in_progress && completed) {
            const seconds = dayjs(completed.datetime).diff(
              dayjs(in_progress.datetime),
              "seconds"
            );
            processing_time = `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
          }
        }

        return (
          <span style={{ display: "flex", alignItems: "center" }}>
            {turnaround_time}
            <span style={{ marginLeft: "5px", fontSize: "10px", opacity: 0.7 }}>
              / {processing_time}
            </span>
          </span>
        );
      },
    },
    {
      title: "Datetime",
      key: "datetime",
      render: (_: any, record: any) => {
        const dt = record.history[0]?.datetime;
        return dt ? dayjs(dt).add(9, "hours").format("YY-MM-DD HH:mm") : "-";
      },
    },
    {
      title: "",
      key: "delete",
      render: (_: any, record: any) => {
        return (
          <Button
            icon={<DeleteOutlined />}
            onClick={() =>
              setEdittingTransactions(
                edittingTransactions.filter((t) => t.id !== record.id)
              )
            }
          />
        );
      },
    },
  ];

  if (userInfo?.role !== "super_admin") {
    columns = columns.filter((c) => c.title !== "Organization");
  }

  if (!isEditing) {
    columns = columns.filter((c) => c.key !== "delete");
  }

  // TODO: admin 도 추가
  if (!userInfo || !["super_admin"].includes(userInfo.role)) {
    return <div style={{ color: "white" }}>Not authorized</div>;
  }

  return (
    <Container>
      <GlobalStyle />
      <FilterSection>
        <FilterGroup>
          <Label>AI Solution:</Label>
          <CellSelect
            value={filters.aiSolution}
            onChange={(e) =>
              setFilters({ ...filters, aiSolution: e.target.value })
            }
          >
            <option value="All">All</option>
            {aiSolutions.map((solution: any) => (
              <option key={solution.app_name} value={solution.app_name}>
                {solution.app_name}
              </option>
            ))}
          </CellSelect>
        </FilterGroup>

        <FilterGroup>
          <Label>Status:</Label>
          <CellSelect
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          >
            <option value="All">All</option>
            <option value="SCHEDULED">SCHEDULED</option>
            <option value="IN PROGRESS">IN PROGRESS</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="FAILED">FAILED</option>
          </CellSelect>
        </FilterGroup>

        <FilterGroup>
          <Label>Date:</Label>
          <DatePicker
            onChange={(date) =>
              setFilters({ ...filters, date: date ? date.toISOString() : null })
            }
            style={{ width: 200 }}
          />
        </FilterGroup>

        {userInfo.role === "super_admin" && (
          <FilterGroup>
            <Label>Organizations:</Label>
            <Select
              mode="multiple"
              value={filters.organizations}
              onChange={(value) =>
                setFilters({ ...filters, organizations: value })
              }
              style={{ width: 200 }}
              dropdownStyle={{
                backgroundColor: "#1e2530",
                color: "#d0d0d0",
              }}
            >
              {organizations.map((org: any) => (
                <Option key={org.id} value={org.id}>
                  {org.name}
                </Option>
              ))}
            </Select>
          </FilterGroup>
        )}

        {/* <ButtonGroup>
          {isEditing ? (
            <>
              <Button type="primary" onClick={() => setIsEditing(false)}>
                Save
              </Button>
              <Button onClick={() => setIsEditing(false)}>Cancel</Button>
            </>
          ) : (
            <Button type="primary" onClick={() => setIsEditing(true)}>
              Edit
            </Button>
          )}
        </ButtonGroup> */}
      </FilterSection>

      <TableContainer>
        <TableHead>
          <TitleTableRow>
            {columns.map((col) => (
              <TableHeader key={col.key} style={{ width: col.width }}>
                {col.title}
              </TableHeader>
            ))}
          </TitleTableRow>
        </TableHead>
        <TableBody>
          {(isEditing ? edittingTransactions : transactions).map((record) => (
            <TableRow key={record.id}>
              {columns.map((col) => (
                <TableCell key={col.key}>
                  {col.render
                    ? col.render(null, record)
                    : record[col.dataIndex]}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </TableContainer>
      <div style={{ textAlign: "center" }}>
        <LoadMoreButton onClick={() => setPage(page + 1)}>
          Load More
        </LoadMoreButton>
      </div>
    </Container>
  );
};

export default Transactions;

const Container = styled.div`
  width: 100%;
  padding: 20px;
  background-color: #1e2530;
  overflow-y: auto;
`;

const FilterSection = styled.div`
  display: flex;
  gap: 20px;
  margin-bottom: 20px;
  flex-wrap: wrap;
  align-items: flex-end;
  background-color: #2c3340;
  padding: 15px;
  border-radius: 4px;
`;

const FilterGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const Label = styled.label`
  color: #bcbecf;
  font-size: 13px;
  font-weight: 500;
`;

const TableContainer = styled.table`
  border-collapse: separate;
  border-spacing: 0;
  width: 100%;
  background-color: #252b37;
  table-layout: fixed;
`;

const TableHead = styled.thead``;

const TitleTableRow = styled.tr`
  background-color: #2c3340;
  height: 40px;
`;

const TableHeader = styled.th`
  text-align: left;
  padding-left: 20px;
  color: #acafb8;
  font-size: 13px;
  font-weight: 500;
`;

const TableBody = styled.tbody``;

const TableRow = styled.tr`
  height: 50px;
  background-color: #1e2530;
  color: #d0d0d0;
  &:hover {
    opacity: 0.8;
  }
`;

const TableCell = styled.td`
  padding-left: 20px;
  border-bottom: 1px solid #171d25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const CellSelect = styled.select`
  width: 200px;
  padding: 8px;
  background-color: #1e2530;
  border: 1px solid #444;
  border-radius: 4px;
  color: #d0d0d0;
  option {
    background-color: #1e2530;
    color: #d0d0d0;
  }
`;

const LoadMoreButton = styled.button`
  margin-top: 20px;
  background-color: transparent;
  border: 1px solid #00aae7;
  color: #00aae7;
  border-radius: 4px;
  font-size: 12px;
  padding: 6px 12px;
  cursor: pointer;
  &:hover {
    opacity: 0.8;
  }
`;
