import { CreateLedgerModule } from './modules/createLedger.js';
import { AlterLedgerModule } from './modules/alterLedger.js';
import { JwtModule } from '../jobwork-trail/jwtModule.js';
import { JwtRegisterModule } from '../jobwork-trail/jwtRegister.js';
import { OwnerJobworkModule, OwnerStockModule } from '../jobwork-trail/jwtOwner.js';

/**
 * Module Registry
 * Central plugin registry for all Tally workspace modules.
 */
export const ModuleRegistry = {
    modules: {
        cretleger: CreateLedgerModule,
        alterledger: AlterLedgerModule,
        jobwork: JwtModule,
        jobregister: JwtRegisterModule,
        'owner-jobwork': OwnerJobworkModule,
        'owner-finished': OwnerStockModule
    },

    get(moduleName) {
        return this.modules[moduleName] || null;
    },

    has(moduleName) {
        return Boolean(this.modules[moduleName]);
    }
};
