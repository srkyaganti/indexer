import { Router } from 'express'
import { createIndexingRequest } from '../services/indexing/indexingConsumer'

const router = Router()

// eslint-disable-next-line @typescript-eslint/no-misused-promises
router.post('/', async (req, res): Promise<void> => {
  const { networkId, address } = req.body
  await createIndexingRequest(networkId, address)
  res.status(200).send()
})

export default router
