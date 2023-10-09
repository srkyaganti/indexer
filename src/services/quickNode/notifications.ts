import { PutCommand, ScanCommand } from '@aws-sdk/lib-dynamodb'
import { config } from '../../config'
import { docClient } from '../../commons/aws/dynamoDb'
import { type INotification } from '../../interfaces/notification'

export const getAllNotifications = async (): Promise<INotification[]> => {
  const command = new ScanCommand({
    ProjectionExpression: 'networkId, quickNodeId',
    TableName: config.aws.resources.dynamodb.QUICKNODE_NOTIFICATIONS.tableName
  })

  const response = await docClient.send(command)

  return (response.Items ?? []).map((item) => ({
    networkId: item.networkId as string,
    quickNodeId: item.quickNodeId as string
  }))
}

export const saveNotification = async (notification: INotification): Promise<void> => {
  const command = new PutCommand({
    TableName: config.aws.resources.dynamodb.QUICKNODE_NOTIFICATIONS.tableName,
    Item: notification
  })

  await docClient.send(command)
}
