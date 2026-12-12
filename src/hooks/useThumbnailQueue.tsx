import { useCallback, useEffect, useRef, useState } from "react";

// ThumbnailTask 인터페이스 정의 추가
interface ThumbnailTask {
  id: string;
  process: () => Promise<void>;
}

const useThumbnailQueue = () => {
  const [queue, setQueue] = useState<ThumbnailTask[]>([]);
  const [processing, setProcessing] = useState<ThumbnailTask[]>([]);
  const maxConcurrent = 4; // 최대 4개 동시 처리
  const processingRef = useRef<ThumbnailTask[]>([]);
  const queueRef = useRef<ThumbnailTask[]>([]);

  processingRef.current = processing;
  queueRef.current = queue;

  // 큐에 썸네일 작업 추가
  const addToQueue = useCallback((item: ThumbnailTask) => {
    // 이미 큐나 처리 중인 목록에 있는 항목은 추가하지 않음
    const isAlreadyInQueue = queueRef.current.some(
      (task) => task.id === item.id
    );
    const isAlreadyProcessing = processingRef.current.some(
      (task) => task.id === item.id
    );

    if (!isAlreadyInQueue && !isAlreadyProcessing) {
      setQueue((prev) => [...prev, item]);
    }
  }, []);

  // 다음 항목 처리 시작
  const processNext = useCallback(() => {
    if (
      queueRef.current.length === 0 ||
      processingRef.current.length >= maxConcurrent
    )
      return;

    // 큐에서 다음 항목 가져오기
    const nextItem = queueRef.current[0];
    setQueue((prev) => prev.slice(1));

    // 처리 목록에 추가
    setProcessing((prev) => [...prev, nextItem]);

    // 작업 실행
    nextItem.process().finally(() => {
      // 처리 완료 시 목록에서 제거
      setProcessing((prev) => prev.filter((item) => item.id !== nextItem.id));
    });
  }, []);

  // 큐나 처리 중인 작업 목록이 변경될 때마다 다음 작업 시작
  useEffect(() => {
    if (queue.length > 0 && processing.length < maxConcurrent) {
      processNext();
    }
  }, [queue.length, processing.length, processNext]);

  return { addToQueue, processing };
};

export default useThumbnailQueue;
