import { Router } from 'express'
import { bulkCreateIndexingRequests } from '../services/indexing/indexingConsumer'
import { type IAddress } from '../interfaces/address'

const router = Router()

// eslint-disable-next-line @typescript-eslint/no-misused-promises
router.post('/', async (req, res): Promise<void> => {
  const accounts = req.body as IAddress[]
  await bulkCreateIndexingRequests(accounts)
  res.status(200).send()
})

export default router
