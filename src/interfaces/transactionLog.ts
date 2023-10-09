export interface ITransactionReceiptLog {
  address: string
  blockHash: string
  blockNumber: string // hex string
  data: string
  logIndex: string // hex string
  removed: boolean
  topics: string[]
  transactionHash: string
  transactionIndex: string // hex string
}
