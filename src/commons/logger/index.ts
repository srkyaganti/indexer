import pino from 'pino'
import { config } from '../../config'
import { Environments } from '../../enums/environments'

const developmentConfig = {
    level: 'debug',
    transport: {
        target: 'pino-pretty',
        options: {
            colorize: true,
            levelFirst: true,
            colorizeObjects: true
        }
    }
};

const productionConfig = {
    level: 'info',
};

export const logger = config.env === Environments.DEVELOPMENT ? pino(developmentConfig) : pino(productionConfig);
