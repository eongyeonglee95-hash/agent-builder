import Foundation
import LocalAuthentication
import Security

public enum GroceryStore: String, Sendable {
    case kurly
    case ssg
}

public enum ShoppingWalletError: Error, Equatable {
    case emptyToken
    case keychain(OSStatus)
    case accessControlUnavailable
    case invalidStoredData
}

// This package belongs in the native app. Never expose its methods through a web view bridge.
public actor ShoppingWallet {
    private let keychain: WalletKeychain

    public init() { keychain = SystemKeychain() }
    init(keychain: WalletKeychain) { self.keychain = keychain }

    private func item(for store: GroceryStore) -> [CFString: Any] {
        [
            kSecClass: kSecClassGenericPassword,
            kSecAttrService: "kr.woorijiphankki.wallet.order-read.v1",
            kSecAttrAccount: store.rawValue,
            kSecAttrSynchronizable: false,
            kSecUseDataProtectionKeychain: true
        ]
    }

    // Called by a native provider adapter after it verifies the grant's issuer and scope.
    // Provider adapters belong to this module so the UI never handles tokens.
    func saveOrderToken(_ token: Data, for store: GroceryStore) throws {
        guard !token.isEmpty else { throw ShoppingWalletError.emptyToken }
        guard let access = SecAccessControlCreateWithFlags(
            nil, kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly, .userPresence, nil
        ) else { throw ShoppingWalletError.accessControlUnavailable }

        let query = item(for: store)
        var newItem = query
        newItem[kSecAttrAccessControl] = access
        newItem[kSecValueData] = token
        let status = keychain.add(newItem)
        if status == errSecDuplicateItem {
            // Rotate in place so cancellation or an error preserves the existing item and its ACL.
            try check(keychain.update(query, values: [kSecValueData: token]))
        } else {
            try check(status)
        }
    }

    func orderToken(for store: GroceryStore) throws -> Data? {
        let context = LAContext()
        context.localizedReason = "이 쇼핑몰에서 장 본 내역을 가져와요."
        defer { context.invalidate() }
        var query = item(for: store)
        query[kSecUseAuthenticationContext] = context
        query[kSecReturnData] = true
        query[kSecMatchLimit] = kSecMatchLimitOne
        let (status, value) = keychain.read(query)
        if status == errSecItemNotFound { return nil }
        try check(status)
        guard let token = value as? Data, !token.isEmpty else {
            throw ShoppingWalletError.invalidStoredData
        }
        return token
    }

    // Remote grant revocation must be handled separately by the merchant adapter.
    public func removeLocalToken(for store: GroceryStore) throws {
        let status = keychain.remove(item(for: store))
        if status != errSecItemNotFound { try check(status) }
    }

    private func check(_ status: OSStatus) throws {
        guard status == errSecSuccess else { throw ShoppingWalletError.keychain(status) }
    }
}

protocol WalletKeychain: Sendable {
    func add(_ item: [CFString: Any]) -> OSStatus
    func update(_ query: [CFString: Any], values: [CFString: Any]) -> OSStatus
    func read(_ query: [CFString: Any]) -> (OSStatus, CFTypeRef?)
    func remove(_ query: [CFString: Any]) -> OSStatus
}

private struct SystemKeychain: WalletKeychain {
    func add(_ item: [CFString: Any]) -> OSStatus {
        SecItemAdd(item as CFDictionary, nil)
    }

    func update(_ query: [CFString: Any], values: [CFString: Any]) -> OSStatus {
        SecItemUpdate(query as CFDictionary, values as CFDictionary)
    }

    func read(_ query: [CFString: Any]) -> (OSStatus, CFTypeRef?) {
        var value: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &value)
        return (status, value)
    }

    func remove(_ query: [CFString: Any]) -> OSStatus {
        SecItemDelete(query as CFDictionary)
    }
}
