import InputField from "./InputField"

type InputFieldProps = React.ComponentProps<typeof InputField>

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const EmailField = (props: Omit<InputFieldProps, 'type'>) => {
  const error =
    props.error ??
    (props.value && !EMAIL_PATTERN.test(String(props.value)) ? 'Invalid email format' : undefined)

  return <InputField {...props} type="email" error={error} />
}
