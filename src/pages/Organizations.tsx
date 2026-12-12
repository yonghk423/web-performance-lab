import React, { useEffect, useState, useRef, useContext, useMemo } from "react";
import styled from "styled-components";
import { Switch, Tabs } from "antd";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import useApiClient from "@/api/ApiContainer";
import { useUserInfo, useSeries } from "@/react-query-hook";
import useStore from "@/store/store";
import { DatePicker, Tree } from "antd";
import dayjs from "dayjs";
import dcmjs from "dcmjs";
import ProtocolTree from "@/features/Protocol/components/ProtocolTree";
import useThumbnailQueue from "@/hooks/useThumbnailQueue";
import ThumbnailImage from "@/features/Protocol/components/ThumbnailImage";
import ImageViewer from "@/features/Protocol/components/ImageViewer";

const { DicomMetaDictionary } = dcmjs.data;

interface AppCore {
  id: number;
  app_name: string;
  version: string;
  created_at: string;
  deleted_at: string | null;
}

interface License {
  id: number;
  created_at: string | null;
  deleted_at: string | null;
  license_start_timestamp: string | null;
  license_end_timestamp: string | null;
  license_count: number | null;
  license_policy: any;
  organization_id: number;
  app_core_id: number;
}

interface User {
  id?: number;
  role: string;
  name: string;
  email: string;
  password?: string;
  phone_number: string;
  is_active: boolean;
  created_at?: string;
  deleted_at?: string | null;
  organization_id: number;
  country: string;
}

interface DataSource {
  id: number;
  type: string;
  name: string;
  url: string;
  is_active: boolean;
  created_at: string;
  deleted_at: string | null;
  organization_id: number;
  policy: { read: boolean; write: boolean; delete: boolean };
}

interface Organization {
  id: number;
  name: string;
  credit: number;
  root_user_id: number; // root_user 정보를 포함
  is_active: boolean;
  created_at: string;
  deleted_at: string | null;
  license_list: License[];
  user_list: User[];
  data_source_list: DataSource[];
}

// 썸네일 로딩 관리를 위한 큐 시스템
interface ThumbnailTask {
  id: string;
  process: () => Promise<void>;
}

interface ThumbnailQueueContextType {
  addToQueue: (item: ThumbnailTask) => void;
  processing: ThumbnailTask[];
}

// 썸네일 큐 컨텍스트 생성
const ThumbnailQueueContext =
  React.createContext<ThumbnailQueueContextType | null>(null);

// 전역 메타데이터 캐시 시스템
const metadataCache = new Map();
const pendingRequests = new Map();

// Study 레벨 메타데이터를 가져오는 중복 요청 방지 함수
const getStudyMetadata = async (studyUID: string, dataSourceId: string, apiClient: any) => {
  const cacheKey = `study-${studyUID}-${dataSourceId}`;
  
  // 캐시에 있으면 캐시된 데이터 반환
  if (metadataCache.has(cacheKey)) {
    return metadataCache.get(cacheKey);
  }
  
  // 진행 중인 요청이 있으면 기존 Promise 반환
  if (pendingRequests.has(cacheKey)) {
    return pendingRequests.get(cacheKey);
  }
  
  // 새로운 요청 생성
  const requestPromise = apiClient.get(
    `/dicomWeb/${dataSourceId}/studies/${studyUID}/metadata`
  ).then((res: any) => {
    // 성공시 캐시에 저장
    metadataCache.set(cacheKey, res.data);
    pendingRequests.delete(cacheKey);
    return res.data;
  }).catch((error: any) => {
    // 실패시 진행 중인 요청에서 제거
    pendingRequests.delete(cacheKey);
    console.error("Failed to fetch study metadata:", error);
    return null;
  });
  
  // 진행 중인 요청에 추가
  pendingRequests.set(cacheKey, requestPromise);
  return requestPromise;
};

// Series 레벨 메타데이터를 가져오는 중복 요청 방지 함수
const getSeriesMetadata = async (studyUID: string, seriesUID: string, dataSourceId: string, apiClient: any) => {
  const cacheKey = `series-${studyUID}-${seriesUID}-${dataSourceId}`;
  
  // 캐시에 있으면 캐시된 데이터 반환
  if (metadataCache.has(cacheKey)) {
    return metadataCache.get(cacheKey);
  }
  
  // 진행 중인 요청이 있으면 기존 Promise 반환
  if (pendingRequests.has(cacheKey)) {
    return pendingRequests.get(cacheKey);
  }
  
  // 새로운 요청 생성
  const requestPromise = apiClient.get(
    `/dicomWeb/${dataSourceId}/studies/${studyUID}/series/${seriesUID}/metadata`
  ).then((res: any) => {
    // 성공시 캐시에 저장
    metadataCache.set(cacheKey, res.data);
    pendingRequests.delete(cacheKey);
    return res.data;
  }).catch((error: any) => {
    // 실패시 진행 중인 요청에서 제거
    pendingRequests.delete(cacheKey);
    console.error("Failed to fetch series metadata:", error);
    throw error;
  });
  
  // 진행 중인 요청에 추가
  pendingRequests.set(cacheKey, requestPromise);
  return requestPromise;
};

// ThumbnailPlaceholder 스타일 컴포넌트 추가
const ThumbnailPlaceholder = styled.div`
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #1e2530;
  color: #acafb8;
  font-size: 14px;
`;

// 썸네일 큐 제공자 컴포넌트
const ThumbnailQueueProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const queueManager = useThumbnailQueue();

  // 컨텍스트 값을 메모이제이션하여 불필요한 리렌더링 방지
  const contextValue = useMemo(() => queueManager, [queueManager]);

  return (
    <ThumbnailQueueContext.Provider value={contextValue}>
      {children}
    </ThumbnailQueueContext.Provider>
  );
};

const Organizations = () => {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [selectedOrgIndex, setSelectedOrgIndex] = useState<number | null>(null);
  const [appCores, setAppCores] = useState<AppCore[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const { data: userInfo } = useUserInfo();
  const apiClient = useApiClient();
  const selectedOrg =
    selectedOrgIndex != null ? organizations[selectedOrgIndex] : null;

  const getOrganizationData = async () => {
    if (userInfo.role == "super_admin") {
      apiClient.get("/admin/organizations").then((res) => {
        setOrganizations(res.data);
      });
    }

    if (userInfo.role == "admin") {
      const orgPromise = apiClient.get(
        `/admin/organizations/${userInfo.organization_id}`
      );
      const userPromise = apiClient.get(
        `/admin/organizations/${userInfo.organization_id}/users`
      );
      const licensePromise = apiClient.get(
        `/admin/organizations/${userInfo.organization_id}/licenses`
      );

      const [orgResponse, userResponse, licenseResponse] = await Promise.all([
        orgPromise,
        userPromise,
        licensePromise,
      ]);

      const org = orgResponse.data;
      org.user_list = userResponse.data.filter((u: User) => !u.deleted_at);
      org.license_list = licenseResponse.data;

      setOrganizations([org]);

      setSelectedOrgIndex(0);
    }
  };

  useEffect(() => {
    if (!userInfo) return;
    getOrganizationData();
  }, [userInfo]);

  useEffect(() => {
    if (userInfo?.role !== "super_admin") return;
    apiClient.get("/admin/app_cores").then((res) => {
      setAppCores(res.data);
    });
  }, [userInfo]);

  const handleRowClick = (index: number) => {
    setSelectedOrgIndex(index === selectedOrgIndex ? null : index);
  };

  const emptyUser: User = {
    role: "user",
    name: "",
    email: "",
    password: "",
    phone_number: "",
    is_active: true,
    country: "",
    organization_id: 0,
  };

  const OrganizationDetails = ({ organization }) => {
    const [edittingOrganization, setEdittingOrganization] =
      useState<Organization | null>(null);
    const [editMode, setEditMode] = useState<boolean>(false);
    const [showAddLicenseModal, setShowAddLicenseModal] = useState(false);
    const [showAddUserModal, setShowAddUserModal] = useState(false);
    const [edittingUser, setEdittingUser] = useState<User | null>(emptyUser);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const { messageAPI } = useStore();



    // 프로토콜 정보 관련 상태
    const [protocolInfo, setProtocolInfo] = useState<any[]>([]);
    const [isProtocolLoading, setIsProtocolLoading] = useState(false);
    const [activeTab, setActiveTab] = useState("general");
    const [protocolTableRows, setProtocolTableRows] = useState<TreeRowData[]>(
      []
    ); // 테이블 행 데이터
    const [selectedProtocol, setSelectedProtocol] = useState(null);

    const [transactions, setTransactions] = useState([]);
    const [isTransactionsLoading, setIsTransactionsLoading] = useState(false);
    const [thumbnailLoading, setThumbnailLoading] = useState(false);

    // Series 데이터 관련 상태 추가
    const [seriesData, setSeriesData] = useState([]);
    // 선택된 썸네일 정보 관련 상태 추가
    const [selectedThumbnail, setSelectedThumbnail] = useState(null);
    // 썸네일의 메타데이터를 저장할 상태 추가
    const [thumbnailMetadata, setThumbnailMetadata] = useState({});

    // DetailsTabKey 타입 추가
    type DetailsTabKey = "header" | "image";

    // 상태 변수 추가
    const [selectedDetailsTab, setSelectedDetailsTab] =
      useState<DetailsTabKey>("header");

    // 탭 변경 핸들러 추가
    const handleDetailsTabChange = (activeKey: DetailsTabKey) => {
      setSelectedDetailsTab(activeKey);
    };

    // organization에서 intermediate 데이터소스 ID 찾기
    const getDataSourceId = () => {
      if (!organization || !organization.data_source_list) return null;

      const intermediateDatasource = organization.data_source_list.find(
        (ds) => ds.name === "samples"
      );

      return intermediateDatasource
        ? intermediateDatasource.id.toString()
        : null;
    };

    // public 데이터소스 확인용 함수 (별도)
    const getPublicDataSourceId = () => {
      if (!organization || !organization.data_source_list) return null;

      const publicDatasource = organization.data_source_list.find(
        (ds) => ds.name === "public"
      );

      return publicDatasource ? publicDatasource.id.toString() : null;
    };

    // 데이터소스 ID 가져오기 (기존 로직 유지)
    const dataSourceId = getDataSourceId();

    // public 데이터소스 ID 가져오기 (새로 추가)
    const publicDataSourceId = getPublicDataSourceId();

    // Series 데이터 가져오기
    const { data: series } = useSeries(dataSourceId);

    // Public 데이터소스에서 Series 데이터 가져오기 (새로 추가)
    const { data: publicSeries } = useSeries(publicDataSourceId);

    // Public 데이터소스 관련 상태 추가
    const [publicSeriesData, setPublicSeriesData] = useState([]);

    // Public 시리즈 데이터 처리 useEffect 추가
    useEffect(() => {
      if (!publicSeries || !selectedProtocol) {
        setPublicSeriesData([]);
        return;
      }

      // 프로토콜과 일치하는 public 시리즈 찾기
      let filteredPublicSeries = publicSeries.filter(
        (item) =>
          item["00080060"]?.Value?.[0] === selectedProtocol.modality &&
          item["00081030"]?.Value?.[0] === selectedProtocol.study_description &&
          item["0008103E"]?.Value?.[0].replace(/\[Clari.*\]\s/, "") ===
            selectedProtocol.series_description
      );

      (async () => {
        const studyUIDs = filteredPublicSeries.reduce((studyUIDs, series) => {
          const studyUID = series["0020000D"]?.Value?.[0];
          if (studyUID) studyUIDs.push(studyUID);
          return studyUIDs;
        }, []);

        // studyUIDs를 10개씩 청크로 나누기
        const chunkSize = 10;
        const chunks = [];
        for (let i = 0; i < studyUIDs.length; i += chunkSize) {
          chunks.push(studyUIDs.slice(i, i + chunkSize));
        }

        // 각 청크를 순차적으로 처리하여 동시 요청 수를 제한
        const studyMetaData = [];
        for (const chunk of chunks) {
          const chunkResults = await Promise.all(
            chunk.map(async (studyUID) => {
              return await getStudyMetadata(studyUID, publicDataSourceId, apiClient);
            })
          );
          studyMetaData.push(...chunkResults);
        }
        filteredPublicSeries = filteredPublicSeries.filter((series) => {
          const studyUID = series["0020000D"]?.Value?.[0];
          let seriesMetaData = null;
          studyMetaData.forEach((study) => {
            if (study[0]["0020000D"]?.Value?.[0] !== studyUID) return;
            seriesMetaData = study.find(
              (ser) =>
                ser["0020000E"]?.Value?.[0] ===
                series["0020000E"]?.Value?.[0].replace(/\[Clari.*\]\s/, "")
            );
          });
          return (
            seriesMetaData["00181030"]?.Value?.[0] ===
              selectedProtocol.protocol_name &&
            seriesMetaData["00180060"]?.Value?.[0] == selectedProtocol.kvp
          );
        });

        if (filteredPublicSeries.length > 0) {
          setPublicSeriesData(filteredPublicSeries);
        } else {
          setPublicSeriesData([]);
        }
      })();
    }, [publicSeries, selectedProtocol, publicDataSourceId]);

    // 선택된 프로토콜과 관련된 시리즈 필터링 및 인스턴스 가져오기
    useEffect(() => {
      if (activeTab === "protocol") {
        fetchProtocolData();
      }
    }, [activeTab]);

    useEffect(() => {
      setSeriesData([]);
      if (!series || !selectedProtocol) {
        return;
      }
      setThumbnailLoading(true);

      let filteredSeries = series.filter(
        (item) =>
          item["00080060"]?.Value?.[0] === selectedProtocol.modality &&
          item["00081030"]?.Value?.[0] === selectedProtocol.study_description &&
          item["0008103E"]?.Value?.[0].replace(/\[Clari.*\]\s/, "") ===
            selectedProtocol.series_description
      );

      (async () => {
        const studyUIDs = filteredSeries.reduce((studyUIDs, series) => {
          const studyUID = series["0020000D"]?.Value?.[0];
          if (studyUID) studyUIDs.push(studyUID);
          return studyUIDs;
        }, []);

        // studyUIDs를 10개씩 청크로 나누기
        const chunkSize = 10;
        const chunks = [];
        for (let i = 0; i < studyUIDs.length; i += chunkSize) {
          chunks.push(studyUIDs.slice(i, i + chunkSize));
        }

        // 각 청크를 순차적으로 처리하여 동시 요청 수를 제한
        const studyMetaData = [];
        for (const chunk of chunks) {
          const chunkResults = await Promise.all(
            chunk.map(async (studyUID) => {
              return await getStudyMetadata(studyUID, dataSourceId, apiClient);
            })
          );
          studyMetaData.push(...chunkResults);
        }
        filteredSeries = filteredSeries.filter((series) => {
          const studyUID = series["0020000D"]?.Value?.[0];
          let seriesMetaData = null;
          studyMetaData.forEach((study) => {
            if (study[0]["0020000D"]?.Value?.[0] !== studyUID) return;
            seriesMetaData = study.find(
              (ser) =>
                ser["0020000E"]?.Value?.[0] ===
                series["0020000E"]?.Value?.[0].replace(/\[Clari.*\]\s/, "")
            );
          });
          return (
            seriesMetaData["00181030"]?.Value?.[0] ===
              selectedProtocol.protocol_name &&
            seriesMetaData["00180060"]?.Value?.[0] == selectedProtocol.kvp
          );
        });

        if (filteredSeries.length > 0) {
          setSeriesData(filteredSeries);
        } else {
          setSeriesData([]);
        }
        setThumbnailLoading(false);
      })();
    }, [series, selectedProtocol, dataSourceId]);

    // 프로토콜 정보 조회 - 수정된 API 호출
    const fetchProtocolInfo = async () => {
      try {
        const response = await apiClient.get(
          `/admin/organizations/${selectedOrg.id}/protocol_infos`
        );
        const filteredProtocolInfo = response.data.filter(
          (item) => !item.series_description.includes("[Clari")
        );

        // 프로토콜 정보 저장
        setProtocolInfo(filteredProtocolInfo);

        // 관련 트랜잭션 데이터도 함께 가져옴
        fetchTransactions();

        // 로딩 완료 후 자동으로 시리즈 레벨까지 확장 (기본 보기)
        setTimeout(() => {
          // 시리즈 레벨까지 표시 - 모든 레벨 확장
          const tableRows: any[] = [];
          const protocolData = filteredProtocolInfo;

          // 데이터 그룹화: 디바이스 -> 스터디
          const deviceGroups = new Map();

          protocolData.forEach((item) => {
            const deviceKey = `${item.modality}_${item.manufacturer}_${item.manufacturer_model_name}`;
            const studyKey = `${item.protocol_name}_${item.study_description}`;

            if (!deviceGroups.has(deviceKey)) {
              deviceGroups.set(deviceKey, new Map());
            }

            if (!deviceGroups.get(deviceKey).has(studyKey)) {
              deviceGroups.get(deviceKey).set(studyKey, []);
            }

            deviceGroups.get(deviceKey).get(studyKey).push(item);
          });

          // 모든 레벨 행 추가
          Array.from(deviceGroups.keys())
            .sort()
            .forEach((deviceKey) => {
              // 디바이스 행 추가 (확장됨)
              const deviceItem = protocolData.find(
                (item) =>
                  `${item.modality}_${item.manufacturer}_${item.manufacturer_model_name}` ===
                  deviceKey
              );

              tableRows.push({
                id: deviceKey,
                name: deviceKey,
                workflow: "-",
                rowKey: deviceKey,
                depth: 1,
                isExpanded: true,
                hasChildren: true,
                isLeaf: false,
                data: deviceItem,
              });

              // 스터디 행 추가 (확장됨)
              Array.from(deviceGroups.get(deviceKey).keys())
                .sort()
                .forEach((studyKey) => {
                  const studyItem = protocolData.find(
                    (item) =>
                      `${item.modality}_${item.manufacturer}_${item.manufacturer_model_name}` ===
                        deviceKey &&
                      `${item.protocol_name}_${item.study_description}` ===
                        studyKey
                  );

                  tableRows.push({
                    id: `${deviceKey}-${studyKey}`,
                    name: studyKey,
                    workflow: "-",
                    rowKey: `${deviceKey}-${studyKey}`,
                    depth: 2,
                    isExpanded: true,
                    hasChildren: true,
                    isLeaf: false,
                    data: studyItem,
                  });

                  // 시리즈 행 추가
                  deviceGroups
                    .get(deviceKey)
                    .get(studyKey)
                    .sort((a, b) =>
                      `${a.series_description}_${a.kvp}KV`.localeCompare(
                        `${b.series_description}_${b.kvp}KV`
                      )
                    )
                    .forEach((item) => {
                      // 워크플로우 정보 찾기 - 미리 로드한 트랜잭션 정보 활용
                      const workflowInfo = findWorkflowInfo(item);
                      const seriesKey = `${item.series_description}_${item.kvp}KV`;

                      tableRows.push({
                        id: `${deviceKey}-${studyKey}-${seriesKey}-${item.id}`,
                        name: seriesKey,
                        workflow: workflowInfo || "-",
                        rowKey: `${deviceKey}-${studyKey}-${seriesKey}-${item.id}`,
                        depth: 3,
                        isExpanded: false,
                        hasChildren: false,
                        isLeaf: true,
                        data: item,
                      });
                    });
                });
            });

          setProtocolTableRows(tableRows);
          setIsProtocolLoading(false);
        }, 100);
      } catch (error) {
        console.error("프로토콜 정보 조회 실패:", error);
        setIsProtocolLoading(false);
      }
    };

    // 프로토콜 아이템에 대한 워크플로우 정보 찾기
    const findWorkflowInfo = (protocolItem) => {
      // 기본 검증

      if (!protocolItem || !transactions.length) return "-";

      try {
        const matchingSeries = series.filter((seriesItem) => {
          const seriesModality = seriesItem["00080060"]?.Value?.[0];
          const seriesStudyDesc = seriesItem["00081030"]?.Value?.[0];
          const seriesDesc = seriesItem["0008103E"]?.Value?.[0];

          return (
            seriesModality === protocolItem.modality &&
            seriesStudyDesc === protocolItem.study_description &&
            seriesDesc === protocolItem.series_description
          );
        });

        if (!matchingSeries.length) return "-";

        // 이 시리즈를 사용한 트랜잭션 찾기
        const seriesIds = matchingSeries
          .map((series) => series["0020000E"]?.Value?.[0])
          .filter(Boolean);

        if (!seriesIds.length) return "-";

        // 트랜잭션에서 해당 시리즈 입력으로 사용한 항목 찾기
        const relatedTransactions = transactions.filter((trans) => {
          return seriesIds.includes(trans.input[0]?.series_instance_uid);
        });

        if (!relatedTransactions.length) return "-";

        // 워크플로우 정보 추출 (앱 이름들)
        const workflows = relatedTransactions
          .map((t) => t.process[t.process.length - 1].app_name)
          .filter((v, i, a) => a.indexOf(v) === i);

        return workflows.join(", ") || "-";
      } catch (error) {
        console.error("Error finding workflow info:", error);
        return "-";
      }
    };

    // 트랜잭션 데이터 가져오기
    const fetchTransactions = async () => {
      if (!organization || !organization.id) return;

      setIsTransactionsLoading(true);
      try {
        // 더 많은 트랜잭션을 가져오기 위해 limit 증가
        const response = await apiClient.get(
          `/admin/transactions?organization_ids=${organization.id}&limit=1000`
        );

        // API 응답에서 트랜잭션 데이터 처리
        const transactionData = response.data.map((transaction) => ({
          ...transaction,
          key: transaction.id,
        }));

        setTransactions(transactionData);
      } catch (error) {
        console.error("Failed to load transactions:", error);
      } finally {
        setIsTransactionsLoading(false);
      }
    };

    // 탭 변경 시
    const handleTabChange = (key) => {
      setActiveTab(key);
      if (key === "protocol") {
        if (protocolInfo.length === 0) {
          setIsProtocolLoading(true);
          // fetchProtocolInfo();
        }
        // 항상 최신 트랜잭션 데이터를 가져오도록 수정
        fetchTransactions();
      }
    };

    useEffect(() => {
      if (editMode) {
        setEdittingOrganization(JSON.parse(JSON.stringify(selectedOrg)));
      }
    }, [editMode]);

    useEffect(() => {
      // 프로토콜 데이터가 로드되고, 시리즈 데이터가 있을 때
      if (protocolInfo?.length > 0 && series?.length > 0) {
        // 시리즈 버튼 클릭 효과 시뮬레이션 - 모든 워크플로우 정보를 표시
        const tableRows = [];
        const deviceGroups = new Map();

        // 데이터 그룹화: 디바이스 -> 스터디 -> 시리즈
        protocolInfo.forEach((item) => {
          const deviceKey = `${item.modality}_${item.manufacturer}_${item.manufacturer_model_name}`;
          const studyKey = `${item.protocol_name}_${item.study_description}`;

          if (!deviceGroups.has(deviceKey)) {
            deviceGroups.set(deviceKey, new Map());
          }

          if (!deviceGroups.get(deviceKey).has(studyKey)) {
            deviceGroups.get(deviceKey).set(studyKey, []);
          }

          deviceGroups.get(deviceKey).get(studyKey).push(item);
        });

        // 모든 레벨 행 추가
        Array.from(deviceGroups.keys())
          .sort()
          .forEach((deviceKey) => {
            // 디바이스 행 추가 (확장됨)
            const deviceItem = protocolInfo.find(
              (item) =>
                `${item.modality}_${item.manufacturer}_${item.manufacturer_model_name}` ===
                deviceKey
            );

            tableRows.push({
              id: deviceKey,
              name: deviceKey,
              workflow: "-",
              rowKey: deviceKey,
              depth: 1,
              isExpanded: true,
              hasChildren: true,
              isLeaf: false,
              data: deviceItem,
            });

            // 스터디 행 추가 (확장됨)
            Array.from(deviceGroups.get(deviceKey).keys())
              .sort()
              .forEach((studyKey) => {
                const studyItem = protocolInfo.find(
                  (item) =>
                    `${item.modality}_${item.manufacturer}_${item.manufacturer_model_name}` ===
                      deviceKey &&
                    `${item.protocol_name}_${item.study_description}` ===
                      studyKey
                );

                tableRows.push({
                  id: `${deviceKey}-${studyKey}`,
                  name: studyKey,
                  workflow: "-",
                  rowKey: `${deviceKey}-${studyKey}`,
                  depth: 2,
                  isExpanded: true,
                  hasChildren: true,
                  isLeaf: false,
                  data: studyItem,
                });

                // 시리즈 행 추가
                deviceGroups
                  .get(deviceKey)
                  .get(studyKey)
                  .sort((a, b) =>
                    `${a.series_description}_${a.kvp}KV`.localeCompare(
                      `${b.series_description}_${b.kvp}KV`
                    )
                  )
                  .forEach((item) => {
                    const seriesKey = `${item.series_description}_${item.kvp}KV`;
                    const workflowInfo = findWorkflowInfo(item);
                    tableRows.push({
                      id: `${deviceKey}-${studyKey}-${seriesKey}-${item.id}`,
                      name: seriesKey,
                      workflow: workflowInfo || "-", // 여기서 워크플로우 데이터 표시
                      rowKey: `${deviceKey}-${studyKey}-${seriesKey}-${item.id}`,
                      depth: 3,
                      isExpanded: false,
                      hasChildren: false,
                      isLeaf: true,
                      data: item,
                    });
                  });
              });
          });

        // 테이블 행 상태 업데이트
        setProtocolTableRows(tableRows);

        // 첫 번째 프로토콜 항목 자동 선택
        if (tableRows.length > 0) {
          const leafItems = tableRows.filter((item) => item.isLeaf);
          if (leafItems.length > 0) {
            setSelectedProtocol(leafItems[0].data);
          }
        }
      }
    }, [protocolInfo, series, transactions]); // 의존성 배열에 필요한 상태 추가

    const handleLicenseDelete = (appCoreId: number) => {
      setEdittingOrganization((s) => {
        if (!s) return s;
        return {
          ...s,
          license_list: s.license_list.filter(
            (l) => l.app_core_id !== appCoreId
          ),
        };
      });
    };

    const handleSave = async () => {
      if (edittingOrganization && selectedOrg) {
        setIsSaving(true);
        try {
          let promises = [];

          // organization 업데이트
          const orgRequest = {};
          if (edittingOrganization.is_active !== selectedOrg.is_active) {
            orgRequest.is_active = edittingOrganization.is_active;
          }
          if (edittingOrganization.name !== selectedOrg.name) {
            orgRequest.name = edittingOrganization.name;
          }
          if (Object.keys(orgRequest).length > 0) {
            const orgResponse = apiClient.patch(
              `/admin/organizations/${edittingOrganization.id}`,
              orgRequest
            );
            promises.push(orgResponse);
          }

          // license 업데이트
          // 기존에 있으나 edit 에 없는 경우는 삭제
          // 기존과 edit 모두 있으나 변경사항이 있는 경우는 업데이트
          // 기존에 없으나 edit 에 있는 경우는 추가
          let AppCoreIdsBefore = selectedOrg.license_list.map(
            (l) => l.app_core_id
          );
          let AppCoreIdsAfter = edittingOrganization.license_list.map(
            (l) => l.app_core_id
          );
          let AppCoreIdsToDelete = AppCoreIdsBefore.filter(
            (id) => !AppCoreIdsAfter.includes(id)
          );
          let AppCoreIdsToAdd = AppCoreIdsAfter.filter(
            (id) => !AppCoreIdsBefore.includes(id)
          );
          let AppCoreIdsToUpdate = AppCoreIdsBefore.filter((id) =>
            AppCoreIdsAfter.includes(id)
          ).filter((id) => {
            let before = selectedOrg.license_list.find(
              (l) => l.app_core_id === id
            );
            let after = edittingOrganization.license_list.find(
              (l) => l.app_core_id === id
            );
            return (
              before.license_start_timestamp !==
                after.license_start_timestamp ||
              before.license_end_timestamp !== after.license_end_timestamp ||
              before.license_count !== after.license_count
            );
          });

          // 삭제
          AppCoreIdsToDelete.forEach((id) => {
            const licenseId = selectedOrg.license_list.find(
              (l) => l.app_core_id === id
            ).id;
            const deleteResponse = apiClient.delete(
              `/admin/organizations/${edittingOrganization.id}/licenses/${licenseId}`
            );
            promises.push(deleteResponse);
          });

          // 추가
          AppCoreIdsToAdd.forEach((id) => {
            const license = edittingOrganization.license_list.find(
              (l) => l.app_core_id === id
            );
            const licenseAddRequest = {
              license_start_timestamp: license.license_start_timestamp,
              license_end_timestamp: license.license_end_timestamp,
              license_count: license.license_count,
              license_policy: license.license_policy || {},
              app_core_id: id,
            };
            const addResponse = apiClient.post(
              `/admin/organizations/${edittingOrganization.id}/licenses`,
              licenseAddRequest
            );
            promises.push(addResponse);
          });

          // 업데이트
          AppCoreIdsToUpdate.forEach((id) => {
            const licenseBefore = selectedOrg.license_list.find(
              (l) => l.app_core_id === id
            );
            const licenseAfter = edittingOrganization.license_list.find(
              (l) => l.app_core_id === id
            );
            const licenseUpdateRequest = { app_core_id: id };
            // TODO: license policy 업데이트
            [
              "license_start_timestamp",
              "license_end_timestamp",
              "license_count",
            ].forEach((key) => {
              if (licenseBefore[key] !== licenseAfter[key]) {
                licenseUpdateRequest[key] = licenseAfter[key];
              }
            });
            const licenseId = selectedOrg.license_list.find(
              (l) => l.app_core_id === id
            ).id;
            const updateResponse = apiClient.patch(
              `/admin/organizations/${edittingOrganization.id}/licenses/${licenseId}`,
              licenseUpdateRequest
            );
            promises.push(updateResponse);
          });

          // user 업데이트
          // 기존에 있으나 edit 에 없는 경우는 삭제
          // 기존과 edit 모두 있으나 변경사항이 있는 경우는 업데이트
          let UserIdsBefore = selectedOrg.user_list.map((u) => u.id);
          let UserIdsAfter = edittingOrganization.user_list.map((u) => u.id);
          let UserIdsToDelete = UserIdsBefore.filter(
            (id) => !UserIdsAfter.includes(id)
          );
          let UserIdsToUpdate = UserIdsBefore.filter((id) =>
            UserIdsAfter.includes(id)
          ).filter((id) => {
            let before = selectedOrg.user_list.find((u) => u.id === id);
            let after = edittingOrganization.user_list.find((u) => u.id === id);
            return (
              before.name !== after.name ||
              before.email !== after.email ||
              before.phone_number !== after.phone_number ||
              before.country !== after.country ||
              before.is_active !== after.is_active ||
              before.role !== after.role
            );
          });
          UserIdsToDelete.forEach((id) => {
            const deleteResponse = apiClient.delete(
              `/admin/organizations/${edittingOrganization.id}/users/${id}`
            );
            promises.push(deleteResponse);
          });
          UserIdsToUpdate.forEach((id) => {
            const userUpdateRequest = {};
            [
              "name",
              "email",
              "phone_number",
              "country",
              "is_active",
              "role",
            ].forEach((key) => {
              if (
                edittingOrganization.user_list.find((u) => u.id === id)[key] !==
                selectedOrg.user_list.find((u) => u.id === id)[key]
              ) {
                userUpdateRequest[key] = edittingOrganization.user_list.find(
                  (u) => u.id === id
                )[key];
              }
            });
            const updateResponse = apiClient.patch(
              `/admin/organizations/${edittingOrganization.id}/users/${id}`,
              userUpdateRequest
            );
            promises.push(updateResponse);
          });

          await Promise.all(promises);

          getOrganizationData();
          setEditMode(false);

          messageAPI.success("Organization updated successfully");
          setIsSaving(false);
        } catch (error) {
          console.log(error);
          messageAPI.error("Failed to update organization");
          setIsSaving(false);
        }
      }
    };

    const handleUserChange = (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
      user: User
    ) => {
      const { name, value } = e.target;

      setEdittingOrganization((prev) => {
        if (!prev) return prev;

        // 변경된 사용자만 찾아서 부분 복사 처리
        const updatedUserList = prev.user_list.map((u) =>
          u.id === user.id ? { ...u, [name]: value } : u
        );

        // 전체 조직 객체도 부분 복사
        return {
          ...prev,
          user_list: updatedUserList,
        };
      });
    };

    const handleAddingUserChange = (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => {
      const { name, value } = e.target;
      setEdittingUser((prev) => {
        if (!prev) return prev;
        return { ...prev, [name]: value };
      });
    };

    const handleAddingUserSubmit = async () => {
      try {
        await apiClient.post(
          `/admin/organizations/${organization.id}/users`,
          edittingUser
        );
        getOrganizationData();
        setShowAddUserModal(false);
        messageAPI.success("User added successfully");
      } catch (error) {
        console.log(error);
        messageAPI.error("Failed to add user");
      }
    };

    const handleUserDelete = async (id: number) => {
      setEdittingOrganization((s) => {
        if (!s) return s;
        return {
          ...s,
          user_list: s.user_list.filter((u) => u.id !== id),
        };
      });
    };

    // 썸네일 클릭 이벤트 핸들러
    const handleThumbnailClick = (seriesItem) => {
      setSelectedThumbnail(seriesItem);
    };

    // 썸네일 메타데이터 업데이트 핸들러
    const handleMetadataUpdate = (seriesUID, metadata) => {
      setThumbnailMetadata((prev) => ({
        ...prev,
        [seriesUID]: metadata,
      }));
    };

    // 노드 확장/축소 토글 함수를 컴포넌트 내부로 이동

    // Details 패널에서 객체를 문자열로 변환하는 함수 추가
    const formatObjectValue = (value, depth = 0) => {
      if (value === null || value === undefined) {
        return "N/A";
      }

      // 최대 재귀 깊이 설정
      if (depth > 5) {
        return "[Nested Object]";
      }

      // 배열 처리
      if (Array.isArray(value)) {
        // 빈 배열
        if (value.length === 0) {
          return "";
        }

        // 기본 타입으로만 구성된 배열은 간단히 표시
        if (value.every((item) => typeof item !== "object" || item === null)) {
          return value.join("\\");
        }

        // 배열 내 객체들은 각각 재귀적으로 처리
        const formattedItems = value.map((item) => {
          if (typeof item === "object" && item !== null) {
            return formatObjectValue(item, depth + 1);
          }
          return String(item);
        });

        return formattedItems.join("\\");
      }

      // 객체 처리
      if (typeof value === "object") {
        try {
          // 날짜 객체 특별 처리
          if (value instanceof Date) {
            return value.toISOString();
          }

          // 객체 복사 및 _vrMap 제거
          const cleanObject = { ...value };
          if (cleanObject._vrMap) delete cleanObject._vrMap;

          // 객체가 비어있는 경우
          if (Object.keys(cleanObject).length === 0) {
            return "{Empty Object}";
          }

          // 객체의 각 속성을 재귀적으로 처리
          const formattedProps = Object.entries(cleanObject).map(
            ([key, propValue]) => {
              let formattedValue;
              if (typeof propValue === "object" && propValue !== null) {
                formattedValue = formatObjectValue(propValue, depth + 1);
              } else {
                formattedValue = String(propValue);
              }
              return `${key}: ${formattedValue}`;
            }
          );

          return `{\n${formattedProps
            .map((prop) => `  ${prop}`)
            .join(",\n")}\n}`;
        } catch (e) {
          return "{Complex Object}";
        }
      }

      // 기본 타입은 문자열로 변환
      return String(value);
    };

    // 당분간은 super admin 권한만 허용
    if (userInfo?.role !== "super_admin") {
      return <div style={{ color: "white" }}>Not Authorized</div>;
    }

    // 스터디 레벨 데이터 생성 함수
    const createStudyLevelData = (deviceKey: string, studyKey: string) => {
      const studyItem = protocolInfo.find(
        (item) =>
          `${item.modality}_${item.manufacturer}_${item.manufacturer_model_name}` ===
            deviceKey &&
          `${item.protocol_name}_${item.study_description}` === studyKey
      );

      return {
        id: `${deviceKey}-${studyKey}`,
        name: studyKey,
        workflow: "-",
        rowKey: `${deviceKey}-${studyKey}`,
        depth: 2,
        isExpanded: false,
        hasChildren: true,
        isLeaf: false,
        data: studyItem,
      };
    };

    // 시리즈 레벨 데이터 생성 함수
    const createSeriesLevelData = (
      deviceKey: string,
      studyKey: string,
      item: any
    ) => {
      const seriesKey = `${item.series_description}_${item.kvp}KV`;
      const workflowInfo = findWorkflowInfo(item);
      return {
        id: `${deviceKey}-${studyKey}-${seriesKey}-${item.id}`,
        name: seriesKey,
        workflow: workflowInfo || "-",
        rowKey: `${deviceKey}-${studyKey}-${seriesKey}-${item.id}`,
        depth: 3,
        isExpanded: false,
        hasChildren: false,
        isLeaf: true,
        data: item,
      };
    };

    // 하위 항목 추가 함수
    const addChildItems = (row: any, updatedRows: any[], index: number) => {
      if (row.depth === 1) {
        addStudyItems(row.rowKey, updatedRows, index);
      } else if (row.depth === 2) {
        addSeriesItems(row.rowKey, updatedRows, index);
      }
    };

    // 스터디 항목 추가 함수
    const addStudyItems = (
      deviceKey: string,
      updatedRows: any[],
      index: number
    ) => {
      const studies = new Set();
      protocolInfo.forEach((item) => {
        if (
          `${item.modality}_${item.manufacturer}_${item.manufacturer_model_name}` ===
          deviceKey
        ) {
          studies.add(`${item.protocol_name}_${item.study_description}`);
        }
      });

      const studyRows = Array.from(studies)
        .sort()
        .map((studyKey) => createStudyLevelData(deviceKey, studyKey as string));

      updatedRows.splice(index + 1, 0, ...studyRows);
    };

    // 시리즈 항목 추가 함수
    const addSeriesItems = (
      rowKey: string,
      updatedRows: any[],
      index: number
    ) => {
      const [deviceKey, studyKey] = rowKey.split("-");
      const seriesItems = protocolInfo.filter(
        (item) =>
          `${item.modality}_${item.manufacturer}_${item.manufacturer_model_name}` ===
            deviceKey &&
          `${item.protocol_name}_${item.study_description}` === studyKey
      );

      const seriesRows = seriesItems
        .sort((a, b) =>
          `${a.series_description}_${a.kvp}KV`.localeCompare(
            `${b.series_description}_${b.kvp}KV`
          )
        )
        .map((item) => createSeriesLevelData(deviceKey, studyKey, item));

      updatedRows.splice(index + 1, 0, ...seriesRows);
    };

    // 행 클릭 핸들러
    const handleRowClick = (row: any) => {
      if (row.isLeaf) {
        setSelectedProtocol(row.data);
        return;
      }

      const updatedRows = [...protocolTableRows];
      const index = updatedRows.findIndex((r) => r.rowKey === row.rowKey);

      if (index >= 0) {
        updatedRows[index] = {
          ...updatedRows[index],
          isExpanded: !updatedRows[index].isExpanded,
        };

        if (updatedRows[index].isExpanded) {
          addChildItems(row, updatedRows, index);
        } else {
          // 축소 시 하위 항목 제거
          const filteredRows = updatedRows.filter(
            (r) =>
              !r.rowKey.startsWith(row.rowKey + "-") || r.rowKey === row.rowKey
          );
          setProtocolTableRows(filteredRows);
          return;
        }

        setProtocolTableRows(updatedRows);
      }
    };

    // 확장/축소 아이콘 클릭 핸들러
    const onExpandClick = (e: React.MouseEvent, row: any) => {
      e.stopPropagation(); // 이벤트 버블링 방지
      handleRowClick(row); // 행 클릭 핸들러 재사용
    };

    // OrganizationDetails 컴포넌트 내부에 fetchProtocolData 함수 추가
    const fetchProtocolData = async () => {
      setIsProtocolLoading(true);
      try {
        // 트랜잭션 데이터를 먼저 가져오기
        if (transactions.length === 0) {
          await fetchTransactions(); // 트랜잭션 데이터를 기다림
        }

        // 프로토콜 정보 가져오기
        const response = await apiClient.get(
          `/admin/organizations/${organization.id}/protocol_infos`
        );
        const filteredProtocolInfo = response.data.filter(
          (item) => !item.series_description.includes("[Clari")
        );

        setProtocolInfo(filteredProtocolInfo);

        // 시리즈 레벨 데이터 자동 생성
        const tableRows = [];
        const deviceGroups = new Map();

        // 데이터 그룹화: 디바이스 -> 스터디 -> 시리즈
        filteredProtocolInfo.forEach((item) => {
          const deviceKey = `${item.modality}_${item.manufacturer}_${item.manufacturer_model_name}`;
          const studyKey = `${item.protocol_name}_${item.study_description}`;

          if (!deviceGroups.has(deviceKey)) {
            deviceGroups.set(deviceKey, new Map());
          }

          if (!deviceGroups.get(deviceKey).has(studyKey)) {
            deviceGroups.get(deviceKey).set(studyKey, []);
          }

          deviceGroups.get(deviceKey).get(studyKey).push(item);
        });

        // 모든 레벨 행 추가 (시리즈 레벨까지)
        Array.from(deviceGroups.keys())
          .sort()
          .forEach((deviceKey) => {
            // 디바이스 행 추가 (확장됨)
            const deviceItem = response.data.find(
              (item) =>
                `${item.modality}_${item.manufacturer}_${item.manufacturer_model_name}` ===
                deviceKey
            );

            tableRows.push({
              id: deviceKey,
              name: deviceKey,
              workflow: "-",
              rowKey: deviceKey,
              depth: 1,
              isExpanded: true,
              hasChildren: true,
              isLeaf: false,
              data: deviceItem,
            });

            // 스터디 행 추가 (확장됨)
            Array.from(deviceGroups.get(deviceKey).keys())
              .sort()
              .forEach((studyKey) => {
                const studyItem = response.data.find(
                  (item) =>
                    `${item.modality}_${item.manufacturer}_${item.manufacturer_model_name}` ===
                      deviceKey &&
                    `${item.protocol_name}_${item.study_description}` ===
                      studyKey
                );

                tableRows.push({
                  id: `${deviceKey}-${studyKey}`,
                  name: studyKey,
                  workflow: "-",
                  rowKey: `${deviceKey}-${studyKey}`,
                  depth: 2,
                  isExpanded: true,
                  hasChildren: true,
                  isLeaf: false,
                  data: studyItem,
                });

                // 시리즈 행 추가
                deviceGroups
                  .get(deviceKey)
                  .get(studyKey)
                  .sort((a, b) =>
                    `${a.series_description}_${a.kvp}KV`.localeCompare(
                      `${b.series_description}_${b.kvp}KV`
                    )
                  )
                  .forEach((item) => {
                    const workflowInfo = findWorkflowInfo(item);
                    const seriesKey = `${item.series_description}_${item.kvp}KV`;
                    tableRows.push({
                      id: `${deviceKey}-${studyKey}-${seriesKey}-${item.id}`,
                      name: seriesKey,
                      workflow: workflowInfo || "-",
                      rowKey: `${deviceKey}-${studyKey}-${seriesKey}-${item.id}`,
                      depth: 3,
                      isExpanded: false,
                      hasChildren: false,
                      isLeaf: true,
                      data: item,
                    });
                  });
              });
          });

        setProtocolTableRows(tableRows);
      } catch (error) {
        console.error("프로토콜 정보를 가져오는 중 오류 발생:", error);
      } finally {
        setIsProtocolLoading(false);
      }
    };

    // OrganizationDetails 컴포넌트 내부에 뷰어 핸들러 추가
    const handleViewerOpen = () => {
      if (!selectedThumbnail || !dataSourceId) return;

      const studyUID = selectedThumbnail["0020000D"]?.Value?.[0];
      if (!studyUID) return;

      const baseUrl = `${import.meta.env.VITE_VIEWER_BASE_URL}`;
      const baseQuery = `StudyInstanceUIDs=${studyUID}&dataSourceId=${dataSourceId}`;
      const url = `${baseUrl}/viewer?${baseQuery}`;

      window.open(url, "_blank");
    };

    // Public 뷰어 핸들러 추가
    const handlePublicViewerOpen = () => {
      if (!selectedThumbnail || !publicDataSourceId) return;

      const studyUID = selectedThumbnail["0020000D"]?.Value?.[0];
      if (!studyUID) return;

      const baseUrl = `${import.meta.env.VITE_VIEWER_BASE_URL}`;
      const baseQuery = `StudyInstanceUIDs=${studyUID}&dataSourceId=${publicDataSourceId}&organizationId=${organization.id}`;
      const url = `${baseUrl}/viewer?${baseQuery}`;

      window.open(url, "_blank");
    };

    // 선택된 썸네일이 public 데이터에 있는지 확인하는 함수 추가
    const isSelectedThumbnailAvailableInPublic = () => {
      if (!selectedThumbnail || !publicSeries) {
        return false;
      }

      const selectedStudyUID = selectedThumbnail["0020000D"]?.Value?.[0];

      const result = publicSeries.some((item) => {
        const itemStudyUID = item["0020000D"]?.Value?.[0];
        return itemStudyUID === selectedStudyUID;
      });

      return result;
    };

    // 개별 썸네일이 public 데이터에 있는지 확인하는 함수 추가
    const isThumbnailAvailableInPublic = (seriesItem) => {
      if (!publicSeries) return false;

      const studyUID = seriesItem["0020000D"]?.Value?.[0];
      return publicSeries.some(
        (item) => item["0020000D"]?.Value?.[0] === studyUID
      );
    };

    // 프로토콜 선택 시 썸네일 선택 초기화
    useEffect(() => {
      setSelectedThumbnail(null);
    }, [selectedProtocol]);

    return (
      <RightContainer>
        {organization ? (
          <div key={organization.id}>
            <StyledTabs activeKey={activeTab} onChange={handleTabChange}>
              <Tabs.TabPane tab="General" key="general">
                <SidePanelContent
                  style={{ height: "calc(100vh - 106px)", overflowY: "auto" }}
                >
                  <SidePanelSection>
                    <SectionTitle>Organization Name</SectionTitle>
                    <SectionContent>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                        }}
                      >
                        <div style={{ flex: 1 }}>
                          {editMode ? (
                            <CellInput
                              type="text"
                              value={edittingOrganization?.name}
                              name="organization_name"
                              onChange={(e) =>
                                setEdittingOrganization((s) => {
                                  s.name = e.target.value;
                                  return { ...s };
                                })
                              }
                            />
                          ) : (
                            organization.name
                          )}
                        </div>

                        {!editMode ? (
                          <EditButton onClick={() => setEditMode(true)}>
                            Edit
                          </EditButton>
                        ) : (
                          <SaveCancelWrapper>
                            <SaveButton onClick={handleSave} disabled={isSaving}>Save</SaveButton>
                            <CancelButton onClick={() => setEditMode(false)}>
                              Cancel
                            </CancelButton>
                          </SaveCancelWrapper>
                        )}
                      </div>
                    </SectionContent>
                  </SidePanelSection>

                  {userInfo?.role === "super_admin" && (
                    <SidePanelSection>
                      <SectionTitle>Active Status</SectionTitle>
                      <SectionContent>
                        <div
                          style={{
                            display: "flex",
                            gap: "5px",
                            alignItems: "center",
                          }}
                        >
                          <span>
                            {(editMode ? edittingOrganization : organization)
                              ?.is_active
                              ? "Yes"
                              : "No"}
                          </span>
                          <Switch
                            checked={
                              (editMode ? edittingOrganization : organization)
                                ?.is_active
                            }
                            disabled={!editMode}
                            onChange={(checked) => {
                              setEdittingOrganization((s) => {
                                s.is_active = checked;
                                return { ...s };
                              });
                            }}
                          />
                        </div>
                      </SectionContent>
                    </SidePanelSection>
                  )}
                  <SidePanelSection>
                    <SectionTitleWrapper>
                      <SectionTitle>License</SectionTitle>
                      {userInfo?.role === "super_admin" && editMode && (
                        <AddLicenseButton
                          disabled={!editMode}
                          onClick={() => {
                            if (editMode) setShowAddLicenseModal(true);
                          }}
                        >
                          Add License
                        </AddLicenseButton>
                      )}
                    </SectionTitleWrapper>
                    <LicenseTable>
                      <LicenseThead>
                        <LicenseHeaderRow>
                          <LicenseHeader>App Name</LicenseHeader>
                          <LicenseHeader>Version</LicenseHeader>
                          <LicenseHeader>Valid From</LicenseHeader>
                          <LicenseHeader>Valid Until</LicenseHeader>
                          <LicenseHeader>Remaining Count</LicenseHeader>
                          {userInfo?.role === "super_admin" && editMode && (
                            <LicenseHeader style={{ width: "100px" }}>
                              Actions
                            </LicenseHeader>
                          )}
                        </LicenseHeaderRow>
                      </LicenseThead>
                      <LicenseTbody>
                        {(userInfo?.role === "super_admin" && editMode
                          ? edittingOrganization
                          : organization
                        )?.license_list.length > 0 ? (
                          (userInfo?.role === "super_admin" && editMode
                            ? edittingOrganization
                            : organization
                          )?.license_list
                            .sort((a, b) => a.app_core_id - b.app_core_id)
                            .map((license) => {
                              return (
                                <LicenseRow key={license.app_core_id}>
                                  <LicenseCell>
                                    {appCores.find(
                                      (app) => app.id === license.app_core_id
                                    )?.app_name || license.app_name}
                                  </LicenseCell>
                                  <LicenseCell>
                                    {appCores.find(
                                      (app) => app.id === license.app_core_id
                                    )?.version || license.version}
                                  </LicenseCell>
                                  <LicenseCell>
                                    {userInfo?.role === "super_admin" &&
                                    editMode ? (
                                      <DatePicker
                                        defaultValue={
                                          license.license_start_timestamp
                                            ? dayjs(
                                                license.license_start_timestamp,
                                                "YYYY-MM-DDTHH:mm:ss"
                                              )
                                            : null
                                        }
                                        onChange={(date, dateString) => {
                                          const dateTime = dateString
                                            ? `${dateString}T00:00:00+0000`
                                            : null;
                                          setEdittingOrganization((s) => {
                                            s.license_list = s.license_list.map(
                                              (l) =>
                                                l.app_core_id ===
                                                license.app_core_id
                                                  ? {
                                                      ...l,
                                                      license_start_timestamp:
                                                        dateTime,
                                                    }
                                                  : l
                                            );
                                            return { ...s };
                                          });
                                        }}
                                      />
                                    ) : license.license_start_timestamp ? (
                                      license.license_start_timestamp.split(
                                        "T"
                                      )[0]
                                    ) : (
                                      "-"
                                    )}
                                  </LicenseCell>
                                  <LicenseCell>
                                    {userInfo?.role === "super_admin" &&
                                    editMode ? (
                                      <DatePicker
                                        defaultValue={
                                          license.license_end_timestamp
                                            ? dayjs(
                                                license.license_end_timestamp,
                                                "YYYY-MM-DDTHH:mm:ss"
                                              )
                                            : null
                                        }
                                        onChange={(date, dateString) => {
                                          const dateTime = dateString
                                            ? `${dateString}T23:59:59+0000`
                                            : null;
                                          setEdittingOrganization((s) => {
                                            s.license_list = s.license_list.map(
                                              (l) =>
                                                l.app_core_id ===
                                                license.app_core_id
                                                  ? {
                                                      ...l,
                                                      license_end_timestamp:
                                                        dateTime,
                                                    }
                                                  : l
                                            );
                                            return { ...s };
                                          });
                                        }}
                                      />
                                    ) : license.license_end_timestamp ? (
                                      license.license_end_timestamp.split(
                                        "T"
                                      )[0]
                                    ) : (
                                      "-"
                                    )}
                                  </LicenseCell>
                                  <LicenseCell>
                                    {userInfo?.role === "super_admin" &&
                                    editMode ? (
                                      <CellInput
                                        type="number"
                                        style={{ width: "100%" }}
                                        value={
                                          edittingOrganization.license_list.find(
                                            (l) =>
                                              l.app_core_id ===
                                              license.app_core_id
                                          )?.license_count || ""
                                        }
                                        onChange={(e) => {
                                          setEdittingOrganization((s) => {
                                            s.license_list = s.license_list.map(
                                              (l) =>
                                                l.app_core_id ===
                                                license.app_core_id
                                                  ? {
                                                      ...l,
                                                      license_count: parseInt(
                                                        e.target.value
                                                      ),
                                                    }
                                                  : l
                                            );
                                            return { ...s };
                                          });
                                        }}
                                      />
                                    ) : (
                                      license.license_count
                                    )}
                                  </LicenseCell>
                                  {userInfo?.role === "super_admin" &&
                                    editMode && (
                                      <LicenseCell>
                                        <ActionButton
                                          disabled={!editMode}
                                          onClick={(e) =>
                                            handleLicenseDelete(
                                              license.app_core_id
                                            )
                                          }
                                        >
                                          Delete
                                        </ActionButton>
                                      </LicenseCell>
                                    )}
                                </LicenseRow>
                              );
                            })
                        ) : (
                          <LicenseRow>
                            <LicenseCell colSpan={5}>No License</LicenseCell>
                          </LicenseRow>
                        )}
                      </LicenseTbody>
                    </LicenseTable>
                  </SidePanelSection>
                  <SidePanelSection>
                    <SectionTitleWrapper>
                      <SectionTitle>Users</SectionTitle>
                      {editMode && (
                        <AddUserButton
                          disabled={!editMode}
                          onClick={() => {
                            if (editMode) setShowAddUserModal(true);
                          }}
                        >
                          Add User
                        </AddUserButton>
                      )}
                    </SectionTitleWrapper>
                    <UsersTable>
                      <UsersThead>
                        <UsersHeaderRow>
                          <UsersHeader style={{ width: "200px" }}>
                            Email
                          </UsersHeader>
                          <UsersHeader style={{ width: "120px" }}>
                            Name
                          </UsersHeader>
                          <UsersHeader style={{ width: "100px" }}>
                            Phone
                          </UsersHeader>
                          <UsersHeader style={{ width: "100px" }}>
                            Role
                          </UsersHeader>
                          <UsersHeader style={{ width: "50px" }}>
                            Active
                          </UsersHeader>
                          {editMode && (
                            <UsersHeader style={{ width: "50px" }}>
                              Actions
                            </UsersHeader>
                          )}
                        </UsersHeaderRow>
                      </UsersThead>
                      <UsersTbody>
                        {(editMode
                          ? edittingOrganization
                          : organization
                        )?.user_list.map((u) => (
                          <UsersRow key={u.id}>
                            <UsersCell>{u.email}</UsersCell>
                            <UsersCell>
                              {editMode ? (
                                <CellInput
                                  key={u.id}
                                  type="text"
                                  value={u.name}
                                  name="name"
                                  onChange={(e) => handleUserChange(e, u)}
                                />
                              ) : (
                                u.name
                              )}
                            </UsersCell>
                            <UsersCell>
                              {editMode ? (
                                <CellInput
                                  type="text"
                                  value={u.phone_number}
                                  name="phone_number"
                                  onChange={(e) => handleUserChange(e, u)}
                                />
                              ) : (
                                u.phone_number
                              )}
                            </UsersCell>
                            <UsersCell>
                              {u.role === "super_admin" ? (
                                u.role
                              ) : editMode ? (
                                <CellSelect
                                  value={u.role}
                                  name="role"
                                  onChange={(e) => handleUserChange(e, u)}
                                >
                                  <option value="user">User</option>
                                  <option value="admin">Admin</option>
                                </CellSelect>
                              ) : (
                                u.role
                              )}
                            </UsersCell>
                            <UsersCell>
                              {editMode ? (
                                <Switch
                                  checked={u.is_active}
                                  disabled={!editMode}
                                  onChange={(checked) => {
                                    setEdittingOrganization((s) => {
                                      s.user_list = s.user_list.map((user) =>
                                        user.email === u.email
                                          ? { ...user, is_active: checked }
                                          : user
                                      );
                                      return { ...s };
                                    });
                                  }}
                                />
                              ) : u.is_active ? (
                                "Yes"
                              ) : (
                                "No"
                              )}
                            </UsersCell>
                            {editMode && (
                              <UsersCell>
                                <ActionButton
                                  disabled={!editMode}
                                  onClick={(e) => handleUserDelete(u.id)}
                                >
                                  Delete
                                </ActionButton>
                              </UsersCell>
                            )}
                          </UsersRow>
                        ))}
                        {organization.user_list.length === 0 && (
                          <UsersRow>
                            <UsersCell colSpan={4}>No Users</UsersCell>
                          </UsersRow>
                        )}
                      </UsersTbody>
                    </UsersTable>
                  </SidePanelSection>
                </SidePanelContent>
              </Tabs.TabPane>
              <Tabs.TabPane tab="Protocol" key="protocol">
                <ProtocolContainer>
                  <PanelGroup
                    direction="horizontal"
                    style={{ width: "100%", height: "100%" }}
                  >
                    <Panel defaultSize={40}>
                      <ProtocolTree
                        isLoading={isProtocolLoading}
                        protocolTableRows={protocolTableRows}
                        selectedProtocol={selectedProtocol}
                        onRowClick={handleRowClick}
                        onExpandClick={onExpandClick}
                        onDeviceClick={() => {
                          // Device 레벨만 표시 로직
                          if (!protocolInfo.length) return;
                          if (transactions.length === 0) {
                            fetchTransactions();
                          }

                          const tableRows = [];
                          const deviceGroups = new Map();

                          // 데이터 그룹화: 디바이스 -> 스터디 -> 시리즈
                          protocolInfo.forEach((item) => {
                            const deviceKey = `${item.modality}_${item.manufacturer}_${item.manufacturer_model_name}`;
                            const studyKey = `${item.protocol_name}_${item.study_description}`;
                            const seriesKey = `${item.series_description}_${item.kvp}KV`;
                            if (!deviceGroups.has(deviceKey)) {
                              deviceGroups.set(deviceKey, new Map());
                            }

                            if (!deviceGroups.get(deviceKey).has(studyKey)) {
                              deviceGroups.get(deviceKey).set(studyKey, []);
                            }

                            deviceGroups
                              .get(deviceKey)
                              .get(studyKey)
                              .push(item);
                          });

                          // 디바이스 레벨만 표시
                          Array.from(deviceGroups.keys())
                            .sort()
                            .forEach((deviceKey) => {
                              const deviceItem = protocolInfo.find(
                                (item) =>
                                  `${item.modality}_${item.manufacturer}_${item.manufacturer_model_name}` ===
                                  deviceKey
                              );

                              const workflowInfo = findWorkflowInfo(deviceItem);
                              tableRows.push({
                                id: deviceKey,
                                name: deviceKey,
                                workflow: workflowInfo || "-",
                                rowKey: deviceKey,
                                depth: 1,
                                isExpanded: false,
                                hasChildren: true,
                                isLeaf: false,
                                data: deviceItem,
                              });
                            });

                          setProtocolTableRows(tableRows);
                        }}
                        onStudyClick={() => {
                          // Study 레벨까지 표시 로직
                          if (!protocolInfo.length) return;
                          if (transactions.length === 0) {
                            fetchTransactions();
                          }

                          const tableRows = [];
                          const deviceGroups = new Map();

                          // 데이터 그룹화: 디바이스 -> 스터디 -> 시리즈
                          protocolInfo.forEach((item) => {
                            const deviceKey = `${item.modality}_${item.manufacturer}_${item.manufacturer_model_name}`;
                            const studyKey = `${item.protocol_name}_${item.study_description}`;

                            if (!deviceGroups.has(deviceKey)) {
                              deviceGroups.set(deviceKey, new Map());
                            }

                            if (!deviceGroups.get(deviceKey).has(studyKey)) {
                              deviceGroups.get(deviceKey).set(studyKey, []);
                            }

                            deviceGroups
                              .get(deviceKey)
                              .get(studyKey)
                              .push(item);
                          });

                          Array.from(deviceGroups.keys())
                            .sort()
                            .forEach((deviceKey) => {
                              const deviceItem = protocolInfo.find(
                                (item) =>
                                  `${item.modality}_${item.manufacturer}_${item.manufacturer_model_name}` ===
                                  deviceKey
                              );

                              const deviceWorkflowInfo =
                                findWorkflowInfo(deviceItem);
                              tableRows.push({
                                id: deviceKey,
                                name: deviceKey,
                                workflow: deviceWorkflowInfo || "-",
                                rowKey: deviceKey,
                                depth: 1,
                                isExpanded: true,
                                hasChildren: true,
                                isLeaf: false,
                                data: deviceItem,
                              });

                              Array.from(deviceGroups.get(deviceKey).keys())
                                .sort()
                                .forEach((studyKey) => {
                                  const studyItem = protocolInfo.find(
                                    (item) =>
                                      `${item.modality}_${item.manufacturer}_${item.manufacturer_model_name}` ===
                                        deviceKey &&
                                      `${item.protocol_name}_${item.study_description}` ===
                                        studyKey
                                  );

                                  const studyWorkflowInfo =
                                    findWorkflowInfo(studyItem);
                                  tableRows.push({
                                    id: `${deviceKey}-${studyKey}`,
                                    name: studyKey,
                                    workflow: studyWorkflowInfo || "-",
                                    rowKey: `${deviceKey}-${studyKey}`,
                                    depth: 2,
                                    isExpanded: false,
                                    hasChildren: true,
                                    isLeaf: false,
                                    data: studyItem,
                                  });
                                });
                            });

                          setProtocolTableRows(tableRows);
                        }}
                        onSeriesClick={() => {
                          // Series 레벨까지 표시 로직
                          if (!protocolInfo.length) return;
                          if (transactions.length === 0) {
                            fetchTransactions();
                          }

                          const tableRows = [];
                          const deviceGroups = new Map();

                          // 데이터 그룹화: 디바이스 -> 스터디 -> 시리즈
                          protocolInfo.forEach((item) => {
                            const deviceKey = `${item.modality}_${item.manufacturer}_${item.manufacturer_model_name}`;
                            const studyKey = `${item.protocol_name}_${item.study_description}`;

                            if (!deviceGroups.has(deviceKey)) {
                              deviceGroups.set(deviceKey, new Map());
                            }

                            if (!deviceGroups.get(deviceKey).has(studyKey)) {
                              deviceGroups.get(deviceKey).set(studyKey, []);
                            }

                            deviceGroups
                              .get(deviceKey)
                              .get(studyKey)
                              .push(item);
                          });

                          // 모든 레벨 행 추가
                          Array.from(deviceGroups.keys())
                            .sort()
                            .forEach((deviceKey) => {
                              // 디바이스 행 추가 (확장됨)
                              const deviceItem = protocolInfo.find(
                                (item) =>
                                  `${item.modality}_${item.manufacturer}_${item.manufacturer_model_name}` ===
                                  deviceKey
                              );

                              tableRows.push({
                                id: deviceKey,
                                name: deviceKey,
                                workflow: "-",
                                rowKey: deviceKey,
                                depth: 1,
                                isExpanded: true,
                                hasChildren: true,
                                isLeaf: false,
                                data: deviceItem,
                              });

                              // 스터디 행 추가 (확장됨)
                              Array.from(deviceGroups.get(deviceKey).keys())
                                .sort()
                                .forEach((studyKey) => {
                                  const studyItem = protocolInfo.find(
                                    (item) =>
                                      `${item.modality}_${item.manufacturer}_${item.manufacturer_model_name}` ===
                                        deviceKey &&
                                      `${item.protocol_name}_${item.study_description}` ===
                                        studyKey
                                  );

                                  tableRows.push({
                                    id: `${deviceKey}-${studyKey}`,
                                    name: studyKey,
                                    workflow: "-",
                                    rowKey: `${deviceKey}-${studyKey}`,
                                    depth: 2,
                                    isExpanded: true,
                                    hasChildren: true,
                                    isLeaf: false,
                                    data: studyItem,
                                  });

                                  // 시리즈 행 추가
                                  deviceGroups
                                    .get(deviceKey)
                                    .get(studyKey)
                                    .sort((a, b) =>
                                      `${a.series_description}_${a.kvp}KV`.localeCompare(
                                        `${b.series_description}_${b.kvp}KV`
                                      )
                                    )
                                    .forEach((item) => {
                                      const workflowInfo =
                                        findWorkflowInfo(item);
                                      const seriesKey = `${item.series_description}_${item.kvp}KV`;
                                      tableRows.push({
                                        id: `${deviceKey}-${studyKey}-${seriesKey}-${item.id}`,
                                        name: seriesKey,
                                        workflow: workflowInfo || "-",
                                        rowKey: `${deviceKey}-${studyKey}-${seriesKey}-${item.id}`,
                                        depth: 3,
                                        isExpanded: false,
                                        hasChildren: false,
                                        isLeaf: true,
                                        data: item,
                                      });
                                    });
                                });
                            });

                          // 여기에 tableRows를 설정하는 코드 추가
                          setProtocolTableRows(tableRows);
                        }}
                      />
                    </Panel>
                    <PanelResizeHandle className="panel-resize-handle" />
                    <Panel defaultSize={60}>
                      <PreviewContainer>
                        <PanelGroup direction="vertical">
                          <Panel defaultSize={60}>
                            <ThumbnailsContainer>
                              <ThumbnailsHeader>
                                <ThumbnailsTitle>Thumbnails</ThumbnailsTitle>
                                {publicDataSourceId && (
                                  <ViewerButton
                                    onClick={handlePublicViewerOpen}
                                    disabled={
                                      !selectedThumbnail ||
                                      !publicDataSourceId ||
                                      !isSelectedThumbnailAvailableInPublic()
                                    }
                                  >
                                    Open Viewer
                                  </ViewerButton>
                                )}
                              </ThumbnailsHeader>
                              <ThumbnailsGrid>
                                {/* 기존 samples 데이터 */}
                                {seriesData.length > 0 ? (
                                  seriesData.sort((a, b) => {
                                    const aDate = a["00080020"]?.Value?.[0];
                                    const bDate = b["00080020"]?.Value?.[0];
                                    return bDate.localeCompare(aDate);
                                  }).map((seriesItem) => {
                                    const studyUID =
                                      seriesItem["0020000D"]?.Value?.[0];
                                    const seriesUID =
                                      seriesItem["0020000E"]?.Value?.[0];
                                    const hasPublicData =
                                      isThumbnailAvailableInPublic(seriesItem);

                                    return (
                                      <ThumbnailWrapper
                                        key={seriesUID}
                                        onClick={() =>
                                          handleThumbnailClick(seriesItem)
                                        }
                                        className={
                                          selectedThumbnail === seriesItem
                                            ? "selected"
                                            : ""
                                        }
                                      >
                                        <SeriesThumbnail
                                          studyUID={studyUID}
                                          seriesUID={seriesUID}
                                          dataSourceId={dataSourceId}
                                          onMetadataUpdate={
                                            handleMetadataUpdate
                                          }
                                        />
                                        {hasPublicData && (
                                          <PublicDataIndicator>
                                            <PublicDataIcon></PublicDataIcon>
                                          </PublicDataIndicator>
                                        )}
                                        <ThumbnailDescriptionHint>
                                          {thumbnailMetadata[seriesUID]?.StudyDate ? <span>{thumbnailMetadata[seriesUID]?.StudyDate}<br/></span> : null}
                                          {thumbnailMetadata[seriesUID]?.["0027101F"] ? <span>NI:{thumbnailMetadata[seriesUID]?.["0027101F"]}<br/></span> : null}
                                          {thumbnailMetadata[seriesUID]?.["00531043"] ? <span>IR:{thumbnailMetadata[seriesUID]?.["00531043"]}<br/></span> : null}
                                          {thumbnailMetadata[seriesUID]?.SeriesDescription.replace(
                                            /(\[Clari.*\s(D.*E.*)\]\s)?(.*)/,
                                            "$2"
                                          ) ? <span>{thumbnailMetadata[seriesUID]?.SeriesDescription.replace(
                                            /(\[Clari.*\s(D.*E.*)\]\s)?(.*)/,
                                            "$2"
                                          )}</span> : null}
                                        </ThumbnailDescriptionHint>
                                      </ThumbnailWrapper>
                                    );
                                  })
                                ) : (
                                  <NoThumbnailsText>
                                    {thumbnailLoading
                                      ? "Loading thumbnails..."
                                      : "No thumbnails available from samples datasource"}
                                  </NoThumbnailsText>
                                )}
                              </ThumbnailsGrid>
                            </ThumbnailsContainer>
                          </Panel>
                          <PanelResizeHandle className="panel-resize-handle-horizontal" />
                          <Panel defaultSize={40}>
                            <DetailsContainer>
                              <DetailsTabs
                                activeKey={selectedDetailsTab}
                                onChange={(key) =>
                                  handleDetailsTabChange(key as DetailsTabKey)
                                }
                              >
                                <Tabs.TabPane tab="Header" key="header">
                                  {selectedThumbnail ? (
                                    (() => {
                                      const seriesUID =
                                        selectedThumbnail["0020000E"]
                                          ?.Value?.[0];
                                      const metadata =
                                        thumbnailMetadata[seriesUID];

                                      if (!metadata) {
                                        return (
                                          <NoSelectionText>
                                            Loading DICOM metadata...
                                          </NoSelectionText>
                                        );
                                      }

                                      return (
                                        <DicomDetails>
                                          {Object.entries(metadata)
                                            // '_vrMap' 키 필터링 제외
                                            .filter(([key]) => key !== "_vrMap")
                                            .map(([tag, value]) => {
                                              // DICOM 태그 이름 가져오기 시도
                                              let tagName = tag;
                                              try {
                                                // dcmjs의 DicomMetaDictionary를 사용하여 태그 이름 찾기
                                                if (tag.match(/^\d{8}$/)) {
                                                  const tagInfo =
                                                    DicomMetaDictionary.nameMap[
                                                      tag
                                                    ];
                                                  if (tagInfo) {
                                                    tagName = tagInfo;
                                                  }
                                                }
                                              } catch (e) {
                                                console.error(
                                                  "태그 이름 변환 실패:",
                                                  e
                                                );
                                              }

                                              // 값 표시 처리 개선
                                              const displayValue =
                                                formatObjectValue(value);

                                              return (
                                                <ProtocolDetailItem key={tag}>
                                                  <ProtocolDetailLabel
                                                    title={tagName}
                                                  >
                                                    {tagName}:
                                                  </ProtocolDetailLabel>
                                                  <ProtocolDetailValue>
                                                    {displayValue}
                                                  </ProtocolDetailValue>
                                                </ProtocolDetailItem>
                                              );
                                            })}
                                        </DicomDetails>
                                      );
                                    })()
                                  ) : (
                                    <NoSelectionText>
                                      Select a thumbnail to view DICOM header
                                      information.
                                    </NoSelectionText>
                                  )}
                                </Tabs.TabPane>
                                <Tabs.TabPane tab="Image" key="image">
                                  {selectedThumbnail ? (
                                    (() => {
                                      const seriesUID =
                                        selectedThumbnail["0020000E"]
                                          ?.Value?.[0];
                                      const metadata =
                                        thumbnailMetadata[seriesUID];

                                      if (!metadata) {
                                        return (
                                          <NoSelectionText>
                                            Loading Metadata...
                                          </NoSelectionText>
                                        );
                                      }

                                      // 필요한 속성 확인
                                      const studyInstanceUID =
                                        metadata.StudyInstanceUID;
                                      const seriesInstanceUID =
                                        metadata.SeriesInstanceUID;
                                      const instanceUID =
                                        metadata.SOPInstanceUID;

                                      if (
                                        !studyInstanceUID ||
                                        !seriesInstanceUID ||
                                        !instanceUID
                                      ) {
                                        return (
                                          <NoSelectionText>
                                            Missing required DICOM information
                                            for displaying the image.
                                            <br />
                                            <small>
                                              {!studyInstanceUID &&
                                                "StudyInstanceUID missing "}
                                              {!seriesInstanceUID &&
                                                "SeriesInstanceUID 누락 "}
                                              {!instanceUID &&
                                                "SOPInstanceUID 누락"}
                                            </small>
                                          </NoSelectionText>
                                        );
                                      }

                                      return (
                                        <ImageViewer
                                          studyUID={studyInstanceUID}
                                          seriesUID={seriesInstanceUID}
                                          instanceUID={instanceUID}
                                          modality={metadata.Modality}
                                          dataSourceId={dataSourceId}
                                        />
                                      );
                                    })()
                                  ) : (
                                    <NoSelectionText>
                                      Select a thumbnail to display the image.
                                    </NoSelectionText>
                                  )}
                                </Tabs.TabPane>
                              </DetailsTabs>
                            </DetailsContainer>
                          </Panel>
                        </PanelGroup>
                      </PreviewContainer>
                    </Panel>
                  </PanelGroup>
                </ProtocolContainer>
              </Tabs.TabPane>
            </StyledTabs>
          </div>
        ) : (
          <NoSelectionText>Please select an organization.</NoSelectionText>
        )}
        {showAddLicenseModal && (
          <ModalOverlay>
            <ModalContent>
              <h4>Add License</h4>
              {appCores.map((appCore) => (
                <AppLabel key={appCore.id}>
                  <input
                    type="checkbox"
                    value={appCore.id}
                    checked={
                      !!edittingOrganization?.license_list.find(
                        (l) => l.app_core_id === appCore.id
                      )
                    }
                    onChange={(e) => {
                      setEdittingOrganization((s) => {
                        if (!s) return s;

                        if (e.target.checked) {
                          if (
                            !s.license_list.find(
                              (l) => l.app_core_id === appCore.id
                            )
                          ) {
                            return {
                              ...s,
                              license_list: [
                                ...s.license_list,
                                {
                                  id: 0,
                                  created_at: null,
                                  deleted_at: null,
                                  license_start_timestamp: null,
                                  license_end_timestamp: null,
                                  license_count: null,
                                  license_policy: {},
                                  organization_id: s.id,
                                  app_core_id: appCore.id,
                                },
                              ],
                            };
                          }
                        } else {
                          return {
                            ...s,
                            license_list: s.license_list.filter(
                              (l) => l.app_core_id !== appCore.id
                            ),
                          };
                        }
                        return s;
                      });
                    }}
                  />
                  <span>{appCore.app_name}</span>
                  <span>v{appCore.version}</span>
                </AppLabel>
              ))}
              <button onClick={() => setShowAddLicenseModal(false)}>
                Close
              </button>
            </ModalContent>
          </ModalOverlay>
        )}
        {showAddUserModal && (
          <ModalOverlay>
            <ModalContent>
              <h4>Add User</h4>
              <Label>Email</Label>
              <Input
                type="email"
                name="email"
                value={edittingUser?.email || ""}
                onChange={(e) => handleAddingUserChange(e)}
              />
              <Label>Password</Label>
              <Input
                type="text"
                name="password"
                value={edittingUser?.password || ""}
                onChange={(e) => handleAddingUserChange(e)}
              />
              <Label>Name</Label>
              <Input
                type="text"
                name="name"
                value={edittingUser?.name || ""}
                onChange={(e) => handleAddingUserChange(e)}
              />
              <Label>Phone</Label>
              <Input
                type="text"
                name="phone_number"
                value={edittingUser?.phone_number || ""}
                onChange={(e) => handleAddingUserChange(e)}
              />
              <Label>Role</Label>
              <Select
                name="role"
                value={edittingUser?.role || ""}
                onChange={(e) => handleAddingUserChange(e)}
              >
                <option value="user">User</option>
                <option value="admin">Admin</option>
                {userInfo?.role === "super_admin" && (
                  <option value="super_admin">Super Admin</option>
                )}
              </Select>
              <ModalButtonWrapper>
                <ModalButton $primary={true} onClick={handleAddingUserSubmit}>
                  Submit
                </ModalButton>
                <ModalButton onClick={() => setShowAddUserModal(false)}>
                  Cancel
                </ModalButton>
              </ModalButtonWrapper>
            </ModalContent>
          </ModalOverlay>
        )}
      </RightContainer>
    );
  };

  return (
    <RootContainer>
      <ThumbnailQueueProvider>
        {userInfo?.role == "admin" && (
          <OrganizationDetails organization={selectedOrg} />
        )}
        {userInfo?.role == "super_admin" && (
          <PanelGroup direction="horizontal">
            <OrganizationsContainer>
              <Panel defaultSize={60}>
                <LeftContainer>
                  <OrganizationsHeader>Organizations</OrganizationsHeader>
                  <TableContainer>
                    <TableHead>
                      <TitleTableRow>
                        <TableHeader style={{ width: "70px" }}>ID</TableHeader>
                        <TableHeader style={{ width: "180px" }}>
                          Name
                        </TableHeader>
                        <TableHeader style={{ width: "200px" }}>
                          Root User Email
                        </TableHeader>
                        <TableHeader style={{ width: "80px" }}>
                          Active
                        </TableHeader>
                        <TableHeader style={{ width: "150px" }}>
                          Created
                        </TableHeader>
                      </TitleTableRow>
                    </TableHead>
                    <TableBody>
                      {organizations.map((org, index) => {
                        const isSelected = index === selectedOrgIndex;
                        const rootUser = org.user_list.find(
                          (u) => u.id === org.root_user_id
                        );
                        return (
                          <TableRow
                            key={org.id}
                            $isSelected={isSelected}
                            onClick={() => handleRowClick(index)}
                          >
                            <TableCell>{org.id}</TableCell>
                            <TableCell>{org.name}</TableCell>
                            <TableCell>{rootUser?.email}</TableCell>
                            <TableCell>
                              {org.is_active ? "Yes" : "No"}
                            </TableCell>
                            <TableCell>
                              {org.created_at?.split(" ")[0] || "-"}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </TableContainer>
                </LeftContainer>
              </Panel>
              <PanelResizeHandle className="panel-resize-horizontalHandle" />
              <Panel defaultSize={40}>
                <OrganizationDetails
                  key={selectedOrg?.id}
                  organization={selectedOrg}
                />
              </Panel>
            </OrganizationsContainer>
          </PanelGroup>
        )}
      </ThumbnailQueueProvider>
    </RootContainer>
  );
};

export default Organizations;

const RootContainer = styled.div`
  max-width: 100vw;
`;

// 스타일 정의
const OrganizationsContainer = styled.div`
  display: flex;
  flex: 1;
  width: 100%;

  .panel-resize-horizontalHandle {
    background-color: #141b26;
    width: 6px;
    cursor: ew-resize;
    position: relative;
    transition: background 0.3s ease-in-out;
  }

  .panel-resize-horizontalHandle::before {
    content: "";
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 5px;
    height: 20px;
    background-color: #acafb8;
    border-radius: 2px;
    opacity: 1;
  }

  .panel-resize-handle:hover {
    background-color: #293850;
  }
`;

const LeftContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: #252b37;
  overflow-y: auto;
`;

const RightContainer = styled.div`
  flex-direction: column;
  height: calc(100vh - 50px);
  width: 100%;
  background-color: #1e2530;
  padding: 10px;
  overflow-y: auto;

  > div {
    display: flex;
    flex-direction: column;
    flex: 1;
  }
`;

const OrganizationsHeader = styled.div`
  background-color: #2c3340;
  text-align: left;
  padding: 10px 15px;
  color: #bcbecf;
  font-weight: 500;
  display: flex;
  align-items: center;
  height: 50px;
  border-bottom: 2px solid #1e242e;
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
  padding: 6px 263px 6px 58px;
`;

const TableHeader = styled.th`
  text-align: left;
  padding-left: 20px;
  color: #acafb8;
  font-size: 13px;
  font-weight: 500;
`;

const TableBody = styled.tbody``;

const TableRow = styled.tr<{ $isSelected: boolean }>`
  cursor: pointer;
  height: 50px;
  background-color: ${({ $isSelected }) =>
    $isSelected ? "#3f4859" : "#1e2530"};
  color: ${({ $isSelected }) => ($isSelected ? "#00aae7" : "#d0d0d0")};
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

const SidePanelHeader = styled.div`
  background-color: #2c3340;
  text-align: left;
  padding: 10px 15px;
  color: #bcbecf;
  font-weight: 500;
  height: 40px;
  display: flex;
  align-items: center;
`;

const SidePanelContent = styled.div`
  padding: 10px;
  color: #d0d0d0;
`;

const SidePanelSection = styled.div`
  margin-bottom: 16px;
`;

const SectionTitle = styled.h3`
  margin: 0 0 8px;
  font-size: 16px;
  font-weight: 600;
  color: #00aae7;
`;

const SectionTitleWrapper = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
`;

const SectionContent = styled.div`
  font-size: 13px;
  line-height: 1.5;
  color: #acafb8;
  margin-left: 4px;
`;

const NoSelectionText = styled.div`
  margin: auto;
  color: #acafb8;
  position: relative;
  top: 20%;
  text-align: center;
`;

const EditButton = styled.button`
  margin-left: auto;
  background-color: transparent;
  border: 1px solid #00aae7;
  color: #00aae7;
  border-radius: 4px;
  font-size: 12px;
  padding: 2px 8px;
  cursor: pointer;
`;

const SaveCancelWrapper = styled.div`
  margin-left: auto;
  display: flex;
  gap: 8px;
`;

const SaveButton = styled.button`
  background-color: #00aae7;
  border: 1px solid #00aae7;
  color: #252b37;
  border-radius: 4px;
  font-size: 12px;
  padding: 2px 8px;
  cursor: pointer;
`;

const CancelButton = styled.button`
  background-color: transparent;
  border: 1px solid #00aae7;
  color: #00aae7;
  border-radius: 4px;
  font-size: 12px;
  padding: 2px 8px;
  cursor: pointer;
`;

const DeleteButton = styled.button`
  background-color: transparent;
  border: 1px solid #ff4d4f;
  color: #ff4d4f;
  border-radius: 4px;
  font-size: 12px;
  padding: 2px 8px;
  cursor: pointer;

  &:hover {
    opacity: 0.8;
  }
`;

const LicenseTable = styled.table`
  border-collapse: separate;
  border-spacing: 0;
  width: 100%;
  background-color: #252b37;
  table-layout: fixed;
`;

const LicenseThead = styled.thead``;

const LicenseHeaderRow = styled.tr`
  height: 30px;
  background-color: #2c3340;
`;

const LicenseHeader = styled.th`
  text-align: left;
  padding: 8px;
  font-size: 13px;
  font-weight: 500;
  color: #acafb8;
  border-bottom: 1px solid #171d25;
`;

const LicenseTbody = styled.tbody``;

const LicenseRow = styled.tr`
  height: 40px;
  &:hover {
    opacity: 0.8;
  }
  background-color: #1e2530;
`;

const LicenseCell = styled.td`
  padding: 8px;
  border-bottom: 1px solid #171d25;
  color: #d0d0d0;
`;

const UsersTable = styled.table`
  border-collapse: separate;
  border-spacing: 0;
  width: 100%;
  background-color: #252b37;
  table-layout: fixed;
`;

const UsersThead = styled.thead``;

const UsersHeaderRow = styled.tr`
  height: 30px;
  background-color: #2c3340;
`;

const UsersHeader = styled.th`
  text-align: left;
  padding: 8px;
  font-size: 13px;
  font-weight: 500;
  color: #acafb8;
  border-bottom: 1px solid #171d25;
`;

const UsersTbody = styled.tbody``;

const UsersRow = styled.tr`
  height: 40px;
  &:hover {
    opacity: 0.8;
  }
  background-color: #1e2530;
`;

const UsersCell = styled.td`
  padding: 8px;
  border-bottom: 1px solid #171d25;
  color: #d0d0d0;
`;

const CellInput = styled.input`
  width: 100%;
  padding: 8px;
  border: 1px solid #444;
  border-radius: 4px;
`;

const CellSelect = styled.select`
  width: 100%;
  padding: 8px;
  border: 1px solid #444;
  border-radius: 4px;
`;

const ActionButton = styled.button`
  margin-right: 8px;
  background-color: transparent;
  border: 1px solid #00aae7;
  color: #00aae7;
  border-radius: 4px;
  font-size: 11px;
  padding: 2px 6px;
  cursor: pointer;
`;

const AddUserButton = styled.button`
  margin-top: 8px;
  background-color: transparent;
  border: 1px solid #00aae7;
  color: #00aae7;
  border-radius: 4px;
  font-size: 12px;
  padding: 2px 8px;
  cursor: pointer;
`;

const AddLicenseButton = styled.button`
  margin-top: 8px;
  background-color: transparent;
  border: 1px solid #00aae7;
  color: #00aae7;
  border-radius: 4px;
  font-size: 12px;
  padding: 2px 8px;
  cursor: pointer;
`;

const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
`;

const ModalContent = styled.div`
  background-color: #252b37;
  padding: 24px;
  border-radius: 8px;
  width: 500px;
  max-width: 100%;
  color: #bcbecf;
`;

const ModalTitle = styled.h4`
  font-size: 20px;
  margin: 0 0 20px 0;
  color: #ffffff;
  font-weight: 500;
`;

const Label = styled.label`
  display: block;
  margin-bottom: 10px;
  color: #bcbecf;
`;

const AppLabel = styled.label`
  display: flex;
  align-items: center;
  gap: 10px;
  color: #bcbecf;
  font-size: 18px;
`;

const Input = styled.input`
  width: 100%;
  padding: 8px;
  border: 1px solid #444;
  border-radius: 4px;
`;

const Select = styled.select`
  width: 100%;
  padding: 8px;
  border: 1px solid #444;
  border-radius: 4px;
`;

const ModalButtonWrapper = styled.div`
  margin-top: 20px;
  text-align: right;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
`;

const ModalButton = styled.button<{ $primary?: boolean }>`
  background-color: ${({ $primary }) => ($primary ? "#00aae7" : "transparent")};
  border: 1px solid #00aae7;
  color: ${({ $primary }) => ($primary ? "#252b37" : "#00aae7")};
  border-radius: 4px;
  font-size: 12px;
  padding: 2px 8px;
  cursor: pointer;
`;

const StyledTabs = styled(Tabs)`
  display: flex;
  flex-direction: column;
  height: 100%;

  .ant-tabs-nav {
    margin: 0;
    background-color: #2c3340;
  }

  .ant-tabs-tab {
    color: #acafb8;
    padding: 10px 10px;

    &.ant-tabs-tab-active .ant-tabs-tab-btn {
      color: #00aae7;
    }
  }

  .ant-tabs-content {
    flex: 1;
    height: 100%;
    overflow-y: auto;
  }

  .ant-tabs-tabpane {
    height: 100%;
  }
`;

const ProtocolContainer = styled.div`
  display: flex;
  height: calc(100vh - 106px);
  background-color: #1e2530;
  color: #d0d0d0;

  .panel-resize-handle {
    background-color: #141b26;
    width: 6px;
    cursor: ew-resize;
    position: relative;
    transition: background 0.3s ease-in-out;
  }

  .panel-resize-handle::before {
    content: "";
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 5px;
    height: 20px;
    background-color: #acafb8;
    border-radius: 2px;
    opacity: 1;
  }

  .panel-resize-handle-horizontal {
    background-color: #141b26;
    height: 6px;
    cursor: ns-resize;
    position: relative;
    transition: background 0.3s ease-in-out;
  }

  .panel-resize-handle-horizontal::before {
    content: "";
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    height: 5px;
    width: 20px;
    background-color: #acafb8;
    border-radius: 2px;
    opacity: 1;
  }

  .panel-resize-handle:hover,
  .panel-resize-handle-horizontal:hover {
    background-color: #293850;
  }
`;

const TreeContainer = styled.div`
  padding: 10px;
  height: 100%;
  overflow: auto;
  background-color: #1e2530;
  display: flex;
  flex-direction: column;

  .ant-tree {
    background-color: transparent;
    color: #d0d0d0;
    flex: 1;
    overflow: auto;
  }

  .ant-tree-node-content-wrapper.ant-tree-node-selected {
    background-color: #3f4859;
  }

  .ant-tree-treenode {
    padding: 4px 0;
  }
`;

const TreeHeader = styled.div`
  font-size: 16px;
  font-weight: 500;
  color: #00aae7;
  margin-bottom: 15px;
  padding-bottom: 5px;
  border-bottom: 1px solid #3f4859;
  display: flex;
  align-items: center;
  height: 32px; /* ViewerButton과 동일한 높이 맞춤 */
`;

const PreviewContainer = styled.div`
  padding: 10px;
  height: 100%;
  overflow: auto;
  background-color: #1e2530;
`;

const ProtocolDetails = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 15px;
  background-color: #252b37;
  border-radius: 4px;
`;

const ProtocolDetailItem = styled.div`
  display: flex;
  border-bottom: 1px solid #3f4859;
  padding-bottom: 10px;
`;

const ProtocolDetailLabel = styled.div`
  width: 200px;
  font-weight: 500;
  color: #acafb8;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const ProtocolDetailValue = styled.div`
  flex: 1;
  color: #d0d0d0;
  word-break: break-word;
  white-space: pre-wrap;
`;

const TreeControlsContainer = styled.div`
  display: flex;
  gap: 10px;
  margin-bottom: 10px;
  float: right;
`;

const TreeControlButton = styled.button`
  background-color: #2c3340;
  color: #ffffff;
  border: 1px solid #3f4859;
  border-radius: 4px;
  padding: 4px 8px;
  cursor: pointer;
  font-size: 12px;
  transition: background-color 0.2s;

  &:hover {
    background-color: #3f4859;
  }
`;

const ThumbnailsContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: auto;
  padding: 10px;
`;

const ThumbnailsGrid = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 10px;
  overflow: auto;
  height: calc(100% - 30px);
`;

const ThumbnailWrapper = styled.div`
  width: 160px;
  height: 160px;
  background-color: #252b37;
  border-radius: 4px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease-in-out;
  position: relative; /* 오버레이를 위해 추가 */

  &:hover {
    transform: scale(1.05);
    box-shadow: 0 0 10px rgba(0, 170, 231, 0.5);
  }

  &.selected {
    border: 2px solid #00aae7;
    box-shadow: 0 0 15px rgba(0, 170, 231, 0.7);
  }
`;

const ThumbnailImg = styled.img`
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
`;

const NoThumbnailsText = styled.div`
  width: 100%;
  text-align: center;
  margin-top: 50px;
  color: #acafb8;
`;

const DicomDetails = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 15px;
  background-color: #252b37;
  border-radius: 4px;
  overflow: auto;
  max-height: 100%;
`;

const SeriesThumbnail = ({
  studyUID,
  seriesUID,
  dataSourceId,
  onMetadataUpdate,
}) => {
  const [metadata, setMetadata] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const apiClient = useApiClient();
  const thumbnailId = `${studyUID}-${seriesUID}`;
  const queueContext = useContext(ThumbnailQueueContext);

  // 이미 작업이 등록되었는지 추적
  const isTaskRegistered = useRef(false);

  useEffect(() => {
    if (!queueContext || isTaskRegistered.current) return;

    // 썸네일 작업 정의
    const thumbnailTask: ThumbnailTask = {
      id: thumbnailId,
      process: async () => {
        setIsLoading(true);
        setError(null);
        if (dataSourceId === null) {
          setError("No valid data source.");
          setIsLoading(false);
          return Promise.reject("No valid data source.");
        }
        try {
          const response = await getSeriesMetadata(studyUID, seriesUID, dataSourceId, apiClient);

          if (response && response.length > 0) {
            // DICOM 메타데이터를 자연스러운 형식으로 변환
            const dataset = DicomMetaDictionary.naturalizeDataset(
              response[0]
            );

            // 메타데이터 설정
            setMetadata(dataset);

            // SOPInstanceUID가 없는 경우 확인
            if (!dataset.SOPInstanceUID) {
              console.warn("SOPInstanceUID가 없는 메타데이터:", dataset);
            }

            // 메타데이터 업데이트 콜백 호출
            if (onMetadataUpdate && typeof onMetadataUpdate === "function") {
              onMetadataUpdate(seriesUID, dataset);
            }
          } else {
            setError("메타데이터를 찾을 수 없습니다.");
          }
        } catch (error) {
          console.error("메타데이터 로딩 오류:", error);
          setError("메타데이터 로딩 중 오류가 발생했습니다.");
        } finally {
          setIsLoading(false);
        }
        return Promise.resolve();
      },
    };

    // 큐에 작업 추가 (한 번만)
    queueContext.addToQueue(thumbnailTask);
    isTaskRegistered.current = true;
  }, [
    studyUID,
    seriesUID,
    dataSourceId,
    thumbnailId,
    queueContext,
    apiClient,
    onMetadataUpdate,
  ]);

  if (error) {
    return (
      <ThumbnailPlaceholder>
        <span>Error: {error}</span>
      </ThumbnailPlaceholder>
    );
  }

  if (isLoading || !metadata) {
    return (
      <ThumbnailPlaceholder>
        <span>Loading...</span>
      </ThumbnailPlaceholder>
    );
  }

  return (
    <ThumbnailImage
      studyUID={studyUID}
      seriesUID={seriesUID}
      instanceUID={metadata.SOPInstanceUID}
      instance={metadata}
      dataSourceId={dataSourceId}
    />
  );
};

const DetailsContainer = styled.div`
  padding: 10px;
  height: 100%;
  display: flex;
  flex-direction: column;
`;

const DetailsTabs = styled(Tabs)`
  width: 100%;
  height: 100%;

  .ant-tabs-nav {
    margin-bottom: 10px;
  }

  .ant-tabs-tab {
    padding: 8px 16px;
  }

  .ant-tabs-tab-active {
    background-color: #2c3340;
  }

  .ant-tabs-content-holder {
    height: calc(100% - 46px);
    overflow: auto;
  }

  .ant-tabs-content {
    height: 100%;
  }

  .ant-tabs-tabpane {
    height: 100%;
  }
`;

const ThumbnailsHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  min-height: 32px; /* 최소 높이 보장 */
`;

const ThumbnailsTitle = styled.div`
  font-size: 16px;
  font-weight: 500;
  color: #00aae7;
  display: flex;
  align-items: center;
`;

const ViewerButton = styled.button`
  background-color: #0081af;
  color: white;
  border: none;
  border-radius: 4px;
  padding: 6px 12px;
  font-size: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 4px;

  &:disabled {
    background-color: #666;
    cursor: not-allowed;
    opacity: 0.5;
  }

  &:hover:not(:disabled) {
    background-color: #006b94;
  }
`;

const PublicDataIndicator = styled.div`
  position: absolute;
  top: 8px;
  left: 8px;
  z-index: 10;
`;

const PublicDataIcon = styled.div`
  width: 8px;
  height: 8px;
  background-color: #28a745;
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: bold;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
`;

const ThumbnailDescriptionHint = styled.div`
  font-size: 12px;
  color: #acafb8;
  position: absolute;
  top: 0;
  right: 10px;
  width: 100px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  word-break: break-all;
  text-align: right;

  span {
    background-color: rgba(0, 0, 0, 0.5);
    padding: 2px 4px;
    border-radius: 4px;
  }
`;
