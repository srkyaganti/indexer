import { Router } from 'express'
import { consumeWebhookRequests } from '../services/quickNode/processWebhookItems'

const router = Router()

// eslint-disable-next-line @typescript-eslint/no-misused-promises
router.post('/:networkId', async (req, res): Promise<void> => {
  const { networkId } = req.params
  await consumeWebhookRequests(networkId, req.body)
  res.status(200).send()
})

export default router
