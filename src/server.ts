import express from 'express'
import bodyParser from 'body-parser'
import { config } from './config'
import { logger } from './commons/logger'
import indexerController from './controllers/indexRequestsController'

const init = async (): Promise<void> => {
  const server = express()
  server.use(bodyParser.json())

  server.use('/health', (req, res) => {
    res.status(200).send({
      status: 'ok'
    })
  });

  // initialize routes
  server.use('/api/v1/indexing', indexerController)
  server.use('*', (req, res) => {
    res.status(404).send({
      message: 'Route not found'
    })
  })
  // catch all error handler
  server.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
    logger.error(err.message)
    res.status(500).send({
      message: 'Internal server error',
    })
  })

  server.listen(config.port, () => {
    logger.info(`App listening on port ${config.port}`)
  })
}

export default {
  init
}
