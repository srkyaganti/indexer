import { httpClient } from '../../commons/http'
import { config } from '../../config'
import { networkMap } from './commons/networkMap'
import { type IQuickNodeNotification } from './interfaces/notification'

const URL = 'https://api.quicknode.com/quickalerts/rest/v1/notifications'

export interface ICreateNotificationRequest {
  networkId: string
  expression: string
  destinationIds: string[]
}

export const createNotification = async (request: ICreateNotificationRequest): Promise<string> => {
  const response = await httpClient.post(
    URL,
    {
      name: `indexer-${config.env}-${request.networkId}`,
      expression: request.expression,
      network: networkMap[request.networkId],
      destinationIds: request.destinationIds
    },
    {
      headers: {
        'x-api-key': config.quickNode.apiKey
      }
    }
  )

  if (response.status !== 201) {
    throw new Error('Could not create notification')
  }

  return response.data.id
}

export const getNotification = async (id: string): Promise<IQuickNodeNotification> => {
  const response = await httpClient.get(`${URL}/${id}`, {
    headers: {
      'x-api-key': config.quickNode.apiKey
    }
  })

  if (response.status !== 200) {
    throw new Error('Could not get notification')
  }

  return {
    id: response.data.id,
    expression: response.data.expression
  }
}

export interface IUpdateNotificationRequest {
  id: string
  networkId: string
  expression: string
  destinationIds: string[]
}

export const updateNotification = async (request: IUpdateNotificationRequest): Promise<void> => {
  const response = await httpClient.patch(
    `${URL}/${request.id}`,
    {
      name: `indexer-${config.env}-${request.networkId}`,
      expression: request.expression,
      network: networkMap[request.networkId],
      destinationIds: request.destinationIds
    },
    {
      headers: {
        'x-api-key': config.quickNode.apiKey
      }
    }
  )

  if (response.status !== 200) {
    throw new Error('Could not create notification')
  }
}

export const deleteNotification = async (id: string): Promise<void> => {
  const response = await httpClient.delete(`${URL}/${id}`, {
    headers: {
      'x-api-key': config.quickNode.apiKey
    }
  })

  if (response.status !== 200) {
    throw new Error('Could not delete notification')
  }
}
