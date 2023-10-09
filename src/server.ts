import express from 'express'
import bodyParser from 'body-parser'
import { config } from './config'
import { logger } from './commons/logger'
import quickNodeWebhookController from './controllers/quickNodeWebhookController'
import indexerController from './controllers/indexRequestsController'

const init = async (): Promise<void> => {
  const server = express()
  server.use(bodyParser.json({ limit: '1000mb' }))
  server.use(bodyParser.urlencoded({ limit: '1000mb', extended: true }))

  // initialize routes
  server.use('/api/v1/webhooks/quicknode', quickNodeWebhookController)
  server.use('/api/v1/indexing', indexerController)
  server.use('*', (req, res) => {
    res.status(404).send({
      message: 'Route not found'
    })
  })

  server.listen(config.port, () => {
    logger.info(`App listening on port ${config.port}`)
  })
}

export default {
  init
}
