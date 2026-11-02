import { Field, Choice, FormSection, Checks } from './Fields';
import { DISTRICTS, type ListingDraft } from './model';
export interface StepProps {
  draft: ListingDraft;
  update: <K extends keyof ListingDraft>(key: K, value: ListingDraft[K]) => void;
  errors: Record<string, string>;
}
export function LocationStep({ draft: d, update: u, errors: e }: StepProps) {
  return (
    <div className="space-y-8">
      <FormSection title="Loại hình" hint="Mỗi tin thuộc một loại hình">
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { name: 'Phòng trọ', desc: 'Một phòng trong nhà dân, thường dùng chung lối vào.' },
            { name: 'Studio', desc: 'Một phòng ở, có bếp và phòng tắm riêng.' },
            { name: 'Căn hộ dịch vụ', desc: 'Căn hộ có dịch vụ quản lý, thường đã có nội thất.' },
            { name: 'Căn hộ', desc: 'Căn hộ trong chung cư hoặc dự án, có phòng ngủ riêng.' },
          ].map((t) => (
            <label
              key={t.name}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${d.type === t.name ? 'border-navy bg-[#eef3fa]' : 'border-border'}`}
            >
              <input
                type="radio"
                name="property-type"
                value={t.name}
                checked={d.type === t.name}
                onChange={() => u('type', t.name)}
                className="mt-1 size-4 shrink-0 accent-navy"
              />
              <span>
                <strong className="block text-body font-medium text-navy">{t.name}</strong>
                <span className="mt-1 block text-sm text-muted">{t.desc}</span>
              </span>
            </label>
          ))}
        </div>
        {e.type && (
          <p role="alert" className="text-sm text-[#b42318]">
            {e.type}
          </p>
        )}
      </FormSection>
      <FormSection title="Địa điểm" hint="Chỉ hiển thị phường/xã và quận/huyện">
        <Field label="Tỉnh/Thành phố" required>
          <select
            aria-label="Tỉnh/Thành phố"
            className="auth-input"
            value={d.province}
            onChange={(ev) => u('province', ev.target.value)}
          >
            <option>TP. Hồ Chí Minh</option>
          </select>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Quận/Huyện" required error={e.district}>
            <select
              aria-label="Quận/Huyện"
              className="auth-input"
              value={d.district}
              onChange={(ev) => {
                u('district', ev.target.value);
                u('ward', '');
              }}
            >
              <option value="">Chọn quận/huyện</option>
              {Object.keys(DISTRICTS).map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </Field>
          <Field label="Phường/Xã" required error={e.ward}>
            <select
              aria-label="Phường/Xã"
              className="auth-input"
              value={d.ward}
              disabled={!d.district}
              onChange={(ev) => u('ward', ev.target.value)}
            >
              <option value="">Chọn phường/xã</option>
              {(DISTRICTS[d.district] || []).map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field
          label="Địa chỉ chi tiết"
          hint="Số nhà, tên đường hoặc hẻm. Không hiển thị trong bản xem trước công khai."
        >
          <input
            aria-label="Địa chỉ chi tiết"
            autoComplete="street-address"
            className="auth-input"
            value={d.address}
            onChange={(ev) => u('address', ev.target.value)}
            placeholder="Ví dụ: 96/12 Nguyễn Trãi"
          />
        </Field>
        <p className="text-caption text-muted">
          Danh sách địa điểm mẫu, sẽ được thay bằng dữ liệu vị trí từ API.
        </p>
      </FormSection>
      <FormSection title="Tư cách người đăng tin">
        <Choice
          label="Bạn đăng tin với tư cách"
          options={['Chủ nhà', 'Người được ủy quyền']}
          value={d.poster}
          onChange={(v) => u('poster', v)}
        />
        {e.poster && (
          <p role="alert" className="text-sm text-[#b42318]">
            {e.poster}
          </p>
        )}
      </FormSection>
    </div>
  );
}
export function PropertyStep({ draft: d, update: u, errors: e }: StepProps) {
  return (
    <div className="space-y-8">
      <FormSection title="Thông tin cơ bản" hint="Bắt buộc">
        <Field
          label="Tiêu đề tin đăng"
          required
          hint={`${d.title.length}/100 ký tự · Không chèn số điện thoại hoặc đường dẫn.`}
          error={e.title}
        >
          <input
            aria-label="Tiêu đề tin đăng"
            maxLength={100}
            className="auth-input"
            value={d.title}
            onChange={(ev) => u('title', ev.target.value)}
          />
        </Field>
        <Field
          label="Diện tích sử dụng (m²)"
          required
          hint="Không gồm khu vực sử dụng chung."
          error={e.area}
        >
          <input
            aria-label="Diện tích sử dụng"
            type="number"
            min="1"
            max="10000"
            step="0.1"
            className="auth-input max-w-52"
            value={d.area}
            onChange={(ev) => u('area', ev.target.value)}
          />
        </Field>
      </FormSection>
      <FormSection title="Cấu trúc căn nhà" hint={`Theo loại hình: ${d.type || 'chưa chọn'}`}>
        {(d.type === 'Studio' || d.type === 'Phòng trọ') && (
          <>
            <Choice
              label="Có gác lửng"
              options={['Có', 'Không']}
              value={d.loft}
              onChange={(v) => u('loft', v)}
            />
            {d.loft === 'Có' && (
              <Field label="Diện tích gác lửng (m²)" error={e.loftArea}>
                <input
                  aria-label="Diện tích gác lửng"
                  type="number"
                  min="1"
                  className="auth-input max-w-52"
                  value={d.loftArea}
                  onChange={(ev) => u('loftArea', ev.target.value)}
                />
              </Field>
            )}
          </>
        )}
        <Choice
          label="Nhà vệ sinh"
          options={['Riêng', 'Chung']}
          value={d.bathroom}
          onChange={(v) => u('bathroom', v)}
        />
        <Choice
          label="Khu vực bếp"
          options={['Riêng', 'Chung', 'Không có']}
          value={d.kitchen}
          onChange={(v) => u('kitchen', v)}
        />
        <Choice
          label="Ban công"
          options={['Có', 'Không']}
          value={d.balcony}
          onChange={(v) => u('balcony', v)}
        />
        <Choice
          label="Cửa sổ"
          options={['Có', 'Không']}
          value={d.window}
          onChange={(v) => u('window', v)}
        />
      </FormSection>
      <FormSection title="Nội thất và trang thiết bị">
        <Choice
          label="Tình trạng nội thất"
          options={['Không nội thất', 'Nội thất cơ bản', 'Đầy đủ nội thất']}
          value={d.furnishing}
          onChange={(v) => u('furnishing', v)}
        />
        <Checks
          label="Trang thiết bị hiện có"
          options={[
            'Máy lạnh',
            'Quạt',
            'Giường',
            'Nệm',
            'Tủ quần áo',
            'Bàn làm việc',
            'Tủ lạnh',
            'Máy giặt',
            'Máy nước nóng',
            'Bếp nấu',
            'Máy hút mùi',
            'Sofa',
          ]}
          values={d.equipment}
          onChange={(v) => u('equipment', v)}
        />
      </FormSection>
      <FormSection title="Tiện ích và điều kiện sinh hoạt">
        <Checks
          label="Tiện ích tại khu nhà"
          options={[
            'Chỗ để xe máy',
            'Chỗ để ô tô',
            'Thang máy',
            'Camera an ninh',
            'Bảo vệ',
            'Khóa cửa điện tử',
            'Wifi/Internet',
            'Khu giặt phơi chung',
            'Sân thượng',
            'Hệ thống phòng cháy chữa cháy',
          ]}
          values={d.amenities}
          onChange={(v) => u('amenities', v)}
        />
        <Choice
          label="Lối đi"
          options={['Riêng', 'Chung']}
          value={d.entrance}
          onChange={(v) => u('entrance', v)}
        />
        <RulesFields draft={d} update={u} errors={e} />
      </FormSection>
      <FormSection title="Tình trạng căn nhà">
        <AvailabilityFields draft={d} update={u} errors={e} />
        <p className="text-caption text-muted">
          Tin đăng một phòng độc lập, số phòng còn trống cố định là 1.
        </p>
      </FormSection>
      <FormSection title="Mô tả căn nhà" hint="Tối thiểu 50 ký tự">
        <Field
          label="Mô tả"
          required
          error={e.description}
          hint={`${d.description.length}/2000 ký tự · Nội dung sẽ hiển thị công khai.`}
        >
          <textarea
            aria-label="Mô tả căn nhà"
            rows={8}
            maxLength={2000}
            className="auth-input py-3"
            value={d.description}
            onChange={(ev) => u('description', ev.target.value)}
            placeholder="Mô tả không gian, nội thất, tiện ích và các hạn chế thực tế. Không nhập thông tin liên hệ ở đây."
          />
        </Field>
      </FormSection>
    </div>
  );
}
export function AvailabilityFields({ draft: d, update: u, errors: e }: StepProps) {
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-medium text-navy">
        Khi nào người thuê có thể nhận phòng?
      </legend>
      <div className="space-y-2">
        {[
          {
            id: 'now',
            label: 'Có thể nhận ngay',
            desc: 'Căn nhà đã sẵn sàng để người thuê chuyển vào.',
          },
          {
            id: 'date',
            label: 'Nhận phòng từ ngày cụ thể',
            desc: 'Chọn ngày căn nhà sẽ sẵn sàng cho thuê.',
          },
          {
            id: 'flexible',
            label: 'Thời gian linh hoạt',
            desc: 'Trao đổi và thống nhất với người thuê.',
          },
        ].map((o) => (
          <label
            key={o.id}
            className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${d.availability === o.id ? 'border-navy bg-[#eef3fa]' : 'border-border'}`}
          >
            <input
              type="radio"
              name="availability"
              className="mt-1 size-4 shrink-0 accent-navy"
              checked={d.availability === o.id}
              onChange={() => u('availability', o.id)}
            />
            <span>
              <strong className="block text-sm font-medium text-navy">{o.label}</strong>
              <span className="mt-1 block text-caption text-muted">{o.desc}</span>
            </span>
          </label>
        ))}
      </div>
      {d.availability === 'date' && (
        <Field label="Ngày nhận phòng" required error={e.availableDate}>
          <input
            type="date"
            aria-label="Ngày nhận phòng"
            value={d.availableDate}
            onChange={(ev) => u('availableDate', ev.target.value)}
            className="auth-input mt-3"
          />
        </Field>
      )}
    </fieldset>
  );
}
export function RulesFields({ draft: d, update: u }: StepProps) {
  return (
    <>
      <Choice
        label="Quy định giờ giấc"
        options={['Tự do giờ giấc', 'Có quy định giờ giấc']}
        value={d.curfew}
        onChange={(v) => u('curfew', v)}
      />
      {d.curfew === 'Có quy định giờ giấc' && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Giờ đóng cửa">
            <input
              aria-label="Giờ đóng cửa"
              type="time"
              className="auth-input"
              value={d.closeTime}
              onChange={(ev) => u('closeTime', ev.target.value)}
            />
          </Field>
          <Field label="Giờ mở cửa">
            <input
              aria-label="Giờ mở cửa"
              type="time"
              className="auth-input"
              value={d.openTime}
              onChange={(ev) => u('openTime', ev.target.value)}
            />
          </Field>
        </div>
      )}
      <Choice
        label="Nuôi thú cưng"
        options={['Có', 'Không', 'Cần trao đổi trước']}
        value={d.pets}
        onChange={(v) => u('pets', v)}
      />
      {d.pets === 'Cần trao đổi trước' && (
        <input
          aria-label="Ghi chú thú cưng"
          placeholder="Điều kiện nuôi thú cưng (không bắt buộc)"
          className="auth-input"
          value={d.petsNote}
          onChange={(ev) => u('petsNote', ev.target.value)}
        />
      )}
      <Choice
        label="Nấu ăn"
        options={['Có', 'Không', 'Có điều kiện']}
        value={d.cooking}
        onChange={(v) => u('cooking', v)}
      />
    </>
  );
}
export function TermsStep(props: StepProps) {
  const { draft: d, update: u, errors: e } = props;
  return (
    <div className="space-y-8">
      <FormSection title="Thời gian nhận phòng" hint="Dùng chung với bước 2">
        <AvailabilityFields {...props} />
      </FormSection>
      <FormSection title="Thời hạn thuê và hợp đồng">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Thời hạn thuê tối thiểu" required>
            <select
              aria-label="Thời hạn thuê tối thiểu"
              className="auth-input"
              value={d.minLease}
              onChange={(ev) => u('minLease', ev.target.value)}
            >
              {['1', '3', '6', '12', '24'].map((v) => (
                <option key={v} value={v}>
                  {v} tháng
                </option>
              ))}
            </select>
          </Field>
          <Field label="Thời hạn hợp đồng" error={e.contractMonths}>
            <select
              aria-label="Thời hạn hợp đồng"
              className="auth-input"
              value={d.contractMonths}
              onChange={(ev) => u('contractMonths', ev.target.value)}
            >
              {['1', '3', '6', '12', '24', '36'].map((v) => (
                <option key={v} value={v}>
                  {v} tháng
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Choice
          label="Gia hạn hợp đồng"
          options={['Có thể gia hạn theo thỏa thuận', 'Không gia hạn', 'Trao đổi khi gần hết hạn']}
          value={d.renewal}
          onChange={(v) => u('renewal', v)}
        />
        <Field
          label="Báo trước khi trả phòng"
          hint="Điều kiện dự kiến của chủ nhà, chưa phải thỏa thuận đã ký."
        >
          <select
            aria-label="Báo trước khi trả phòng"
            className="auth-input"
            value={d.noticeDays}
            onChange={(ev) => u('noticeDays', ev.target.value)}
          >
            {['7', '15', '30', '60'].map((v) => (
              <option key={v} value={v}>
                {v} ngày
              </option>
            ))}
          </select>
        </Field>
      </FormSection>
      <FormSection title="Số người ở và quy định sinh hoạt">
        <Field label="Số người ở tối đa" required error={e.maxTenants}>
          <input
            aria-label="Số người ở tối đa"
            type="number"
            min="1"
            max="50"
            className="auth-input max-w-52"
            value={d.maxTenants}
            onChange={(ev) => u('maxTenants', ev.target.value)}
          />
        </Field>
        <p className="rounded-lg bg-surface p-3 text-caption text-muted">
          Các quy định dưới đây dùng chung với bước 2. Sửa ở đây sẽ cập nhật cùng một thông tin.
        </p>
        <RulesFields {...props} />
      </FormSection>
      <FormSection title="Các quy định khác">
        <Choice
          label="Khách đến thăm"
          options={['Được phép', 'Cần thông báo', 'Có giới hạn']}
          value={d.visitors}
          onChange={(v) => u('visitors', v)}
        />
        <Choice
          label="Hút thuốc"
          options={[
            'Không hút thuốc trong căn nhà',
            'Chỉ tại khu vực được phép',
            'Không có quy định riêng',
          ]}
          value={d.smoking}
          onChange={(v) => u('smoking', v)}
        />
        <Choice
          label="Tiếng ồn"
          options={['Tuân thủ nội quy chung', 'Có khung giờ hạn chế']}
          value={d.noise}
          onChange={(v) => u('noise', v)}
        />
        {d.noise === 'Có khung giờ hạn chế' && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Từ">
              <input
                aria-label="Bắt đầu giờ yên tĩnh"
                type="time"
                className="auth-input"
                value={d.quietStart}
                onChange={(ev) => u('quietStart', ev.target.value)}
              />
            </Field>
            <Field label="Đến">
              <input
                aria-label="Kết thúc giờ yên tĩnh"
                type="time"
                className="auth-input"
                value={d.quietEnd}
                onChange={(ev) => u('quietEnd', ev.target.value)}
              />
            </Field>
          </div>
        )}
      </FormSection>
      <FormSection title="Điều kiện và lưu ý khác">
        <Field label="Quy định khác (nếu có)" hint={`${d.otherRules.length}/1000 ký tự`}>
          <textarea
            aria-label="Quy định khác"
            rows={5}
            maxLength={1000}
            className="auth-input py-3"
            value={d.otherRules}
            onChange={(ev) => u('otherRules', ev.target.value)}
          />
        </Field>
      </FormSection>
    </div>
  );
}
