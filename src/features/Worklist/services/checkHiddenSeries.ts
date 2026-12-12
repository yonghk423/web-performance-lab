type SeriesReference = { series_instance_uid: string };
type Transaction = { input: SeriesReference[]; output?: SeriesReference[] };

export function checkHiddenSeries(
  seriesUIDs: string[],
  transactions: Transaction[],
  seriesInstanceUID: string,
  sample: { Modality: string }
) {
  const isAIOutput = transactions.some((transaction) =>
    transaction.output?.some((output) => output.series_instance_uid == seriesInstanceUID)
  );
  const transactionWithoutInputSeries = transactions.find(
    (transaction) => !seriesUIDs.includes(transaction.input[0].series_instance_uid)
  );
  const replacement = transactionWithoutInputSeries?.output?.[0];
  const isReplacingOriginal = replacement && replacement.series_instance_uid == seriesInstanceUID;
  const isVisibleModality = ["CT", "MG", "PT", "MR", "CR", "DX"].includes(sample.Modality);

  return (!isReplacingOriginal && isAIOutput) || !isVisibleModality;
}
