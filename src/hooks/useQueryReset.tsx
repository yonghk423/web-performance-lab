import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useMetaData } from "@/react-query-hook/useMetaData";
import { useStudies } from "@/react-query-hook";

interface UseQueryResetProps {
  studyKey: string;
  dataSourceId: string;
}

export const useQueryReset = ({
  studyKey,
  dataSourceId,
}: UseQueryResetProps) => {
  const queryClient = useQueryClient();
  const { refetch: refetchMetaData } = useMetaData(studyKey);
  const { refetch: refetchStudies } = useStudies(dataSourceId);

  const resetQueries = useCallback(async () => {
    try {
      // metadata 쿼리 무효화 및 새로운 데이터 fetch
      await queryClient.invalidateQueries({
        queryKey: ["metaData", studyKey],
      });
      await refetchMetaData();

      // studies 쿼리 무효화 및 새로운 데이터 fetch
      await queryClient.invalidateQueries({ queryKey: ["studies"] });
      await refetchStudies();

      // studyKey와 필요한 다른 값들이 모두 있는지 확인
      if (studyKey && dataSourceId) {
        console.log(
          "리패치 시작 - studyKey:",
          studyKey,
          "dataSourceId:",
          dataSourceId
        );
      } else {
        console.log("metadata 리패치 건너뜀 - 필요한 값 없음:", {
          studyKey,
          dataSourceId,
        });
      }
    } catch (error) {
      console.error("데이터 리셋 중 오류 발생:", error);
      throw error; // 에러를 상위로 전파하여 컴포넌트에서 처리할 수 있도록 함
    }
  }, [queryClient, studyKey, dataSourceId, refetchMetaData, refetchStudies]);

  return { resetQueries };
};
