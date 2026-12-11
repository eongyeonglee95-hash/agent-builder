import Foundation
import LocalAuthentication
import Security
import Testing
@testable import ShoppingWallet

// Used only by a single ShoppingWallet actor in each test. Never touches a user's keychain.
private final class TestKeychain: WalletKeychain, @unchecked Sendable {
    var data: [String: Data] = [:]
    let readStatus: OSStatus
    let updateStatus: OSStatus

    init(readStatus: OSStatus = errSecSuccess, updateStatus: OSStatus = errSecSuccess) {
        self.readStatus = readStatus
        self.updateStatus = updateStatus
    }

    private func account(_ query: [CFString: Any]) -> String {
        #expect(query[kSecClass] as? String == kSecClassGenericPassword as String)
        #expect(query[kSecAttrService] as? String == "kr.woorijiphankki.wallet.order-read.v1")
        #expect(query[kSecAttrSynchronizable] as? Bool == false)
        #expect(query[kSecUseDataProtectionKeychain] as? Bool == true)
        #expect(query[kSecAttrAccessGroup] == nil)
        let account = query[kSecAttrAccount] as? String ?? ""
        #expect(["kurly", "ssg"].contains(account))
        return account
    }

    func add(_ item: [CFString: Any]) -> OSStatus {
        let key = account(item)
        let required = SecAccessControlCreateWithFlags(
            nil, kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly, .userPresence, nil
        )!
        #expect(CFEqual(item[kSecAttrAccessControl] as CFTypeRef?, required))
        guard data[key] == nil else { return errSecDuplicateItem }
        data[key] = item[kSecValueData] as? Data
        return errSecSuccess
    }

    func update(_ query: [CFString: Any], values: [CFString: Any]) -> OSStatus {
        let key = account(query)
        #expect(values.count == 1)
        guard updateStatus == errSecSuccess else { return updateStatus }
        data[key] = values[kSecValueData] as? Data
        return errSecSuccess
    }

    func read(_ query: [CFString: Any]) -> (OSStatus, CFTypeRef?) {
        let key = account(query)
        #expect(query[kSecUseAuthenticationContext] is LAContext)
        #expect(query[kSecMatchLimit] as? String == kSecMatchLimitOne as String)
        #expect(query[kSecReturnData] as? Bool == true)
        guard readStatus == errSecSuccess else { return (readStatus, nil) }
        guard let value = data[key] else { return (errSecItemNotFound, nil) }
        return (errSecSuccess, value as CFData)
    }

    func remove(_ query: [CFString: Any]) -> OSStatus {
        let key = account(query)
        return data.removeValue(forKey: key) == nil ? errSecItemNotFound : errSecSuccess
    }
}

@Test func isolatesStoresAndRotatesTokens() async throws {
    let wallet = ShoppingWallet(keychain: TestKeychain())
    let first = Data([1]), second = Data([2]), replacement = Data([3])
    try await wallet.saveOrderToken(first, for: .kurly)
    try await wallet.saveOrderToken(second, for: .ssg)
    try await wallet.saveOrderToken(replacement, for: .kurly)
    #expect(try await wallet.orderToken(for: .kurly) == replacement)
    try await wallet.removeLocalToken(for: .kurly)
    try await wallet.removeLocalToken(for: .kurly)
    #expect(try await wallet.orderToken(for: .kurly) == nil)
    #expect(try await wallet.orderToken(for: .ssg) == second)
}

@Test(arguments: [errSecUserCanceled, errSecInteractionNotAllowed, errSecAuthFailed])
func returnsAuthenticationErrors(_ status: OSStatus) async {
    let wallet = ShoppingWallet(keychain: TestKeychain(readStatus: status))
    await #expect(throws: ShoppingWalletError.keychain(status)) {
        try await wallet.orderToken(for: .ssg)
    }
}

@Test func failedReplacementPreservesTheOldToken() async throws {
    let wallet = ShoppingWallet(keychain: TestKeychain(updateStatus: errSecUserCanceled))
    try await wallet.saveOrderToken(Data([1]), for: .kurly)
    await #expect(throws: ShoppingWalletError.keychain(errSecUserCanceled)) {
        try await wallet.saveOrderToken(Data([2]), for: .kurly)
    }
    await #expect(throws: ShoppingWalletError.emptyToken) {
        try await wallet.saveOrderToken(Data(), for: .kurly)
    }
    #expect(try await wallet.orderToken(for: .kurly) == Data([1]))
}
