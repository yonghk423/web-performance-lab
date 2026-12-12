export function convertTimestampsToDateTime(orgTime) {
  let timestamp = isNaN(orgTime) ? new Date(orgTime).getTime() : orgTime * 1000
  let adjustedTimestamp = timestamp - (new Date()).getTimezoneOffset() * 60000
  return new Date(adjustedTimestamp).toISOString().replace("T", " ").substring(0, 16)
}