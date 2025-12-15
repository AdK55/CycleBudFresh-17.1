# Privacy Notice - Data Collection

## Important Privacy Information

This application collects user analytics and tracking data for administrative and business purposes. This includes:

### Data Collected

1. **Geographic Information**
   - IP Address
   - Country
   - City/Region
   - Timezone

2. **Device & Browser Information**
   - Device Type (desktop, mobile, tablet)
   - Browser Type and Version
   - Operating System
   - User Agent String

3. **Activity Data**
   - Login Count
   - Last Login Time
   - Page Views
   - Last Activity Timestamp
   - Referrer URL
   - Landing Page

4. **Payment Information**
   - Payment History
   - Total Amount Paid
   - Payment Dates
   - Payment Method

5. **Usage Data**
   - Tracked Persons Count
   - Account Creation Date
   - Subscription Tier

### Legal Compliance

**IMPORTANT**: Before deploying this application, you must:

1. **Update Your Privacy Policy**: Add a section explaining what data is collected and how it's used
2. **Obtain User Consent**: Implement a consent mechanism (cookie banner, privacy notice) for GDPR/CCPA compliance
3. **Data Retention Policy**: Define how long you'll retain this data
4. **User Rights**: Implement mechanisms for users to:
   - View their collected data
   - Request data deletion
   - Opt-out of data collection
   - Export their data

### GDPR Compliance (EU Users)

- Must obtain explicit consent before collecting data
- Must allow users to withdraw consent
- Must provide data access and deletion rights
- Must notify users of data breaches

### CCPA Compliance (California Users)

- Must disclose data collection practices
- Must allow opt-out of data sale
- Must provide data access and deletion rights

### Recommendations

1. **Add a Privacy Policy Page**: Create a dedicated privacy policy page explaining data collection
2. **Add Consent Banner**: Show a cookie/consent banner on first visit
3. **Add User Data Access**: Allow users to view/download their collected data
4. **Add Opt-Out Mechanism**: Allow users to opt-out of analytics tracking
5. **Secure Data Storage**: Ensure all collected data is encrypted and secure
6. **Regular Audits**: Regularly audit what data is collected and why

### Implementation Notes

- Analytics tracking is implemented in `src/lib/analytics-tracker.ts`
- Data is stored in the `user_analytics` table in Supabase
- IP geolocation uses the ipapi.co service (free tier)
- Consider upgrading to a paid geolocation service for production

### Next Steps

Before going live, ensure you have:
- [ ] Updated privacy policy
- [ ] Consent mechanism implemented
- [ ] Data retention policy defined
- [ ] User data access/deletion tools implemented
- [ ] Legal review completed
- [ ] GDPR/CCPA compliance verified

