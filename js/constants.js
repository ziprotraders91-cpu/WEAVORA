/**
 * Core Constants Module
 * Application-wide colors, storage keys, stages, ledger groups, and Tally module definitions
 */
export const Constants = {
    COLORS: {
        WINE: '#512631',
        WINE_DEEP: '#3d1c25',
        WINE_SOFT: '#6b3945',
        CHAMPAGNE: '#C49A78',
        IVORY: '#F7F0E9',
        PAPER: '#FFFCF9',
        INK: '#30272A',
        MUTED: '#887C7D',
        LINE: '#E9DFD8',
        DANGER: '#B74646',
        SUCCESS: '#28a745',
        WARNING: '#d97706'
    },

    STORAGE_KEYS: {
        IS_LOGGED_IN: 'isLoggedIn',
        LAST_USER: 'lastUser',
        LOGIN_TIME: 'loginTime',
        REMEMBER_USER: 'rememberUser',
        LAST_USERNAME: 'lastUsername',
        CURRENT_USER_DATA: 'currentUserData',
        STOCK_DATA: 'weavora_stock',
        LEDGER_GROUPS: 'weavora_ledger_groups',
        LEDGERS: 'weavora_ledgers'
    },

    STAGES: {
        FRESH_KORA: 'Fresh / Kora',
        CUTTING: 'Cutting',
        EMBROIDERY: 'Embroidery',
        FINISHED: 'Finished',
        LOTT: 'Lott / Damage'
    },

    DEFAULT_LEDGER_GROUPS: [
        {
            id: 'cutting',
            name: 'Cutting',
            category: 'Jobwork',
            fieldType: 'basic',
            outstation: false,
            isDefault: true
        },
        {
            id: 'calender',
            name: 'Calender',
            category: 'Jobwork',
            fieldType: 'basic',
            outstation: false,
            isDefault: true
        },
        {
            id: 'embroidery',
            name: 'Embroidery',
            category: 'Jobwork',
            fieldType: 'basic',
            outstation: false,
            isDefault: true
        },
        {
            id: 'swarovski',
            name: 'Swarovski',
            category: 'Jobwork (Out-of-City)',
            fieldType: 'gst_address',
            outstation: true,
            isDefault: true
        },
        {
            id: 'party',
            name: 'Party',
            category: 'Party',
            fieldType: 'party',
            outstation: false,
            isDefault: true
        },
        {
            id: 'agent',
            name: 'Agent',
            category: 'Agent',
            fieldType: 'basic',
            outstation: false,
            isDefault: true
        },
        {
            id: 'firm',
            name: 'Firm',
            category: 'Own Firm',
            fieldType: 'firm',
            outstation: false,
            isDefault: true
        }
    ],

    TALLY_MODULES: [
        {
            key: 's',
            module: 'stock',
            label: 'Stock In',
            description: 'Record Kariger batches and direct purchases.'
        },
        {
            key: '1',
            module: 'cretleger',
            label: 'Create Ledger',
            description: 'Create new party, jobworker, agent, or firm ledger accounts.'
        },
        {
            key: '2',
            module: 'alterledger',
            label: 'Alter Ledger',
            description: 'Edit, update, or manage existing ledger details.'
        },
        {
            key: '3',
            module: 'jobwork',
            label: 'Job Work',
            description: 'Issue sarees for cutting, embroidery, calender, or Swarovski job work.'
        },
        {
            key: '4',
            module: 'jobregister',
            label: 'Job Work Register',
            description: 'Track all ongoing and completed job work entries.'
        },
        {
            key: '5',
            module: 'naming',
            label: 'Naming & Barcoding',
            description: 'Assign design names, SKU tags, and generate barcodes.'
        },
        {
            key: '6',
            module: 'orderform',
            label: 'Order Form',
            description: 'Create new customer and wholesale saree orders.'
        },
        {
            key: '7',
            module: 'orderregister',
            label: 'Order Form Register',
            description: 'View pending, processing, and completed orders.'
        },
        {
            key: '8',
            module: 'challan',
            label: 'Challan & Packing Slip',
            description: 'Generate dispatch challans and packing slips.'
        },
        {
            key: '9',
            module: 'challanreg',
            label: 'Challan Register',
            description: 'Search and audit all issued delivery challans.'
        },
        {
            key: 'a',
            module: 'party',
            label: 'Party Register',
            description: 'View party-wise balances, transactions, and history.'
        },
        {
            key: 'b',
            module: 'bills',
            label: 'Bills & Hisab',
            description: 'Manage invoices, payments, and kariger/party hisab.'
        },
        {
            key: '0',
            module: 'help',
            label: 'Keyboard Help',
            description: 'View all Tally keyboard shortcuts.'
        },
        {
            key: '!',
            module: 'barcode',
            label: 'Manual Barcode',
            description: 'Print or assign manual barcode stickers.'
        },
        {
            key: '!',
            module: 'manualchallan',
            label: 'Manual Challan',
            description: 'Create a quick manual dispatch challan.'
        },
        {
            key: '!',
            module: 'owner-jobwork',
            label: 'Sarees in JobWork',
            description: 'Owner view of all pending sarees in jobwork.'
        },
        {
            key: '!',
            module: 'owner-finished',
            label: 'Finished & Godam Stock',
            description: 'Owner view of reconciled godam and finished stock.'
        }
    ]
};
